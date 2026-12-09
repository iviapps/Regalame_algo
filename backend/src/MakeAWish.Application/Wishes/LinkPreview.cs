using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Text.RegularExpressions;
using FluentValidation;
using MakeAWish.Application.Abstractions;

namespace MakeAWish.Application.Wishes;

public sealed record LinkPreviewRequest(string Url);

public sealed record LinkPreviewDto(
    string Url,
    string? Title,
    string? ImageUrl,
    decimal? Price,
    string? Currency,
    string? Store);

public sealed class LinkPreviewValidator : AbstractValidator<LinkPreviewRequest>
{
    public LinkPreviewValidator()
    {
        RuleFor(x => x.Url).NotEmpty().MaximumLength(2048).Must(LinkPreviewService.IsHttpUrl)
            .WithMessage("El enlace debe ser una URL http(s) válida.");
    }
}

/// <summary>
/// Saca título, foto, precio y tienda de una página de producto. Solo lee metadatos estándar
/// (Open Graph, Twitter Cards, schema.org/JSON-LD): no ejecuta JavaScript.
/// </summary>
public static partial class LinkPreviewParser
{
    private const int MaxTitleLength = 120;
    private const decimal MaxPrice = 1_000_000m;

    public static LinkPreviewDto Parse(string html, Uri pageUrl)
    {
        var meta = ReadMetaTags(html);
        string? Get(params string[] keys) => keys
            .Select(k => meta.TryGetValue(k, out var v) ? v : null)
            .FirstOrDefault(v => !string.IsNullOrWhiteSpace(v));

        var titleTag = TitleTag().Match(html);
        var title = Get("og:title", "twitter:title", "title")
            ?? (titleTag.Success ? Clean(WebUtility.HtmlDecode(titleTag.Groups[1].Value)) : null);
        title = Truncate(Clean(title), MaxTitleLength);

        var ld = ReadJsonLdOffer(html);
        var price = ParsePrice(Get("product:price:amount", "og:price:amount", "price") ?? ld.Price);
        var currency = NormalizeCurrency(Get("product:price:currency", "og:price:currency", "priceCurrency") ?? ld.Currency);

        // Foto: Open Graph / Twitter; si no, la del producto en JSON-LD, itemprop="image" o <link rel="image_src">.
        var image = Get("og:image:secure_url", "og:image", "twitter:image", "twitter:image:src")
            ?? ReadJsonLdImage(html)
            ?? Get("image")
            ?? (ImageSrcLink().Match(html) is { Success: true } link ? link.Groups[1].Value : null);
        var imageUrl = image is null ? null : PreferHttps(Resolve(pageUrl, WebUtility.HtmlDecode(image)));

        var store = Get("og:site_name") is { } site ? Clean(site) : null;
        store ??= StoreFromHost(pageUrl);

        return new LinkPreviewDto(pageUrl.ToString(), title, imageUrl, price, currency, Truncate(store, 60));
    }

    /// <summary>Lee <meta>; la clave es property/name/itemprop en minúsculas. Gana la primera aparición.</summary>
    internal static Dictionary<string, string> ReadMetaTags(string html)
    {
        var result = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        foreach (Match tag in MetaTag().Matches(html))
        {
            var attrs = AttributePattern().Matches(tag.Value)
                .ToDictionary(a => a.Groups[1].Value.ToLowerInvariant(), a => a.Groups[2].Value, StringComparer.OrdinalIgnoreCase);
            var content = attrs.GetValueOrDefault("content");
            if (content is null) continue;

            foreach (var key in new[] { "property", "name", "itemprop" })
            {
                if (attrs.TryGetValue(key, out var k) && !string.IsNullOrWhiteSpace(k))
                    result.TryAdd(k.Trim(), WebUtility.HtmlDecode(content));
            }
        }
        return result;
    }

    /// <summary>Primera foto de un bloque JSON-LD (propiedad "image": texto, lista u objeto con "url").</summary>
    internal static string? ReadJsonLdImage(string html)
    {
        foreach (Match script in JsonLd().Matches(html))
        {
            try
            {
                using var doc = JsonDocument.Parse(WebUtility.HtmlDecode(script.Groups[1].Value));
                var found = FindImage(doc.RootElement, 0);
                if (found is not null) return found;
            }
            catch (JsonException)
            {
                // Bloque mal formado: lo ignoramos.
            }
        }
        return null;
    }

    private static string? FindImage(JsonElement el, int depth)
    {
        if (depth > 6) return null;
        switch (el.ValueKind)
        {
            case JsonValueKind.String:
                var s = el.GetString();
                return string.IsNullOrWhiteSpace(s) ? null : s;
            case JsonValueKind.Array:
                foreach (var item in el.EnumerateArray())
                {
                    var r = FindImage(item, depth + 1);
                    if (r is not null) return r;
                }
                return null;
            case JsonValueKind.Object:
                if (el.TryGetProperty("image", out var image) && FindImage(image, depth + 1) is { } img) return img;
                if (el.TryGetProperty("url", out var url) && el.TryGetProperty("@type", out var t)
                    && t.ValueKind == JsonValueKind.String && t.GetString() == "ImageObject")
                    return FindImage(url, depth + 1);
                if (el.TryGetProperty("@graph", out var graph)) return FindImage(graph, depth + 1);
                return null;
            default:
                return null;
        }
    }

    /// <summary>La app solo muestra fotos https: casi todas las tiendas sirven la misma foto por https.</summary>
    private static string? PreferHttps(string? url) =>
        url is not null && url.StartsWith("http://", StringComparison.OrdinalIgnoreCase) ? "https://" + url[7..] : url;

    /// <summary>Precio y moneda de un bloque JSON-LD tipo Product/Offer, si lo hay.</summary>
    internal static (string? Price, string? Currency) ReadJsonLdOffer(string html)
    {
        foreach (Match script in JsonLd().Matches(html))
        {
            try
            {
                using var doc = JsonDocument.Parse(WebUtility.HtmlDecode(script.Groups[1].Value));
                var found = FindOffer(doc.RootElement, 0);
                if (found is not null) return found.Value;
            }
            catch (JsonException)
            {
                // Bloque mal formado: lo ignoramos.
            }
        }
        return (null, null);
    }

    private static (string? Price, string? Currency)? FindOffer(JsonElement el, int depth)
    {
        if (depth > 6) return null;
        switch (el.ValueKind)
        {
            case JsonValueKind.Array:
                foreach (var item in el.EnumerateArray())
                {
                    var r = FindOffer(item, depth + 1);
                    if (r is not null) return r;
                }
                return null;
            case JsonValueKind.Object:
                if (el.TryGetProperty("offers", out var offers))
                {
                    var r = FindOffer(offers, depth + 1);
                    if (r is not null) return r;
                }
                if (el.TryGetProperty("price", out var price) && price.ValueKind is JsonValueKind.Number or JsonValueKind.String)
                {
                    var amount = price.ValueKind == JsonValueKind.Number ? price.GetRawText() : price.GetString();
                    var currency = el.TryGetProperty("priceCurrency", out var c) && c.ValueKind == JsonValueKind.String ? c.GetString() : null;
                    return (amount, currency);
                }
                foreach (var prop in el.EnumerateObject())
                {
                    if (prop.Value.ValueKind is JsonValueKind.Array or JsonValueKind.Object)
                    {
                        var r = FindOffer(prop.Value, depth + 1);
                        if (r is not null) return r;
                    }
                }
                return null;
            default:
                return null;
        }
    }

    /// <summary>Acepta "1299", "12,99", "1.299,99" (europeo) y "1,299.99" (anglosajón).</summary>
    internal static decimal? ParsePrice(string? raw)
    {
        if (string.IsNullOrWhiteSpace(raw) || raw.TrimStart().StartsWith('-')) return null;
        var s = Regex.Replace(raw, @"[^\d.,]", "");
        if (s.Length == 0) return null;

        var lastDot = s.LastIndexOf('.');
        var lastComma = s.LastIndexOf(',');
        if (lastDot >= 0 && lastComma >= 0)
        {
            // El último separador es el decimal; el otro, miles.
            s = lastDot > lastComma ? s.Replace(",", "") : s.Replace(".", "").Replace(',', '.');
        }
        else if (lastComma >= 0)
        {
            var digitsAfter = s.Length - lastComma - 1;
            var isDecimalComma = s.Count(c => c == ',') == 1 && digitsAfter is 1 or 2;
            s = isDecimalComma ? s.Replace(',', '.') : s.Replace(",", "");
        }
        else if (lastDot >= 0 && s.Count(c => c == '.') > 1)
        {
            s = s.Replace(".", "");
        }

        if (!decimal.TryParse(s, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var value)) return null;
        return value is >= 0 and <= MaxPrice ? decimal.Round(value, 2) : null;
    }

    private static string? NormalizeCurrency(string? raw)
    {
        var c = raw?.Trim().ToUpperInvariant();
        return c is { Length: 3 } && c.All(char.IsLetter) ? c : null;
    }

    private static string? Resolve(Uri page, string src)
    {
        if (!Uri.TryCreate(page, src.Trim(), out var uri)) return null;
        return uri.Scheme is "http" or "https" ? uri.AbsoluteUri : null;
    }

    private static string? StoreFromHost(Uri page)
    {
        var host = page.Host;
        return host.StartsWith("www.", StringComparison.OrdinalIgnoreCase) ? host[4..] : host;
    }

    private static string? Clean(string? s) =>
        string.IsNullOrWhiteSpace(s) ? null : Regex.Replace(s, @"\s+", " ").Trim();

    private static string? Truncate(string? s, int max) =>
        s is null ? null : s.Length <= max ? s : s[..max];

    [GeneratedRegex("<meta\\b[^>]*>", RegexOptions.IgnoreCase)]
    private static partial Regex MetaTag();

    [GeneratedRegex("([\\w:.-]+)\\s*=\\s*[\"']([^\"']*)[\"']", RegexOptions.IgnoreCase)]
    private static partial Regex AttributePattern();

    [GeneratedRegex("<link\\b[^>]*rel\\s*=\\s*[\"']image_src[\"'][^>]*href\\s*=\\s*[\"']([^\"']+)[\"']", RegexOptions.IgnoreCase)]
    private static partial Regex ImageSrcLink();

    [GeneratedRegex("<title[^>]*>(.*?)</title>", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex TitleTag();

    [GeneratedRegex("<script[^>]*type\\s*=\\s*[\"']application/ld\\+json[\"'][^>]*>(.*?)</script>", RegexOptions.IgnoreCase | RegexOptions.Singleline)]
    private static partial Regex JsonLd();
}


public sealed class LinkPreviewService(IUrlFetcher fetcher, IValidator<LinkPreviewRequest> validator)
{
    public const long MaxPageBytes = 2 * 1024 * 1024;

    public static bool IsHttpUrl(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https";

    public async Task<LinkPreviewDto> PreviewAsync(LinkPreviewRequest req, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(req, ct);
        var page = await fetcher.FetchAsync(new Uri(req.Url.Trim()), MaxPageBytes, ct);
        var html = System.Text.Encoding.UTF8.GetString(page.Body);
        return LinkPreviewParser.Parse(html, page.FinalUrl);
    }
}
