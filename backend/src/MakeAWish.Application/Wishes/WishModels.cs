using FluentValidation;
using MakeAWish.Domain.Entities;

namespace MakeAWish.Application.Wishes;

public sealed record WishLinkDto(Guid Id, string Url, string? Store, decimal? Price);
public sealed record WishImageDto(Guid Id, string Url);

public sealed record WishDto(
    Guid Id,
    Guid OwnerId,
    string Title,
    string? Description,
    string? Notes,
    decimal? Price,
    string Currency,
    WishPriority Priority,
    WishStatus Status,
    IReadOnlyList<string> Tags,
    string? Category,
    IReadOnlyList<WishLinkDto> Links,
    IReadOnlyList<WishImageDto> Images,
    /// <summary>Listas del dueño en las que está. Vacío si quien mira no es el dueño.</summary>
    IReadOnlyList<Guid> ListIds,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt,
    /// <summary>
    /// Estado del deseo para quien lo mira. Es null cuando el que mira es el dueño:
    /// así el dueño nunca recibe quién lo reserva.
    /// </summary>
    WishViewerDto? Viewer);

public sealed record WishViewerDto(bool IsFavorite, bool IsReservedByMe, bool IsReservedByOther);

public sealed record WishLinkInput(string Url, string? Store, decimal? Price);

public sealed record WishUpsertRequest(
    string Title,
    string? Description,
    string? Notes,
    decimal? Price,
    string? Currency,
    WishPriority? Priority,
    WishStatus? Status,
    IReadOnlyList<string>? Tags,
    IReadOnlyList<WishLinkInput>? Links,
    /// <summary>Si se envía, el deseo queda exactamente en estas listas.</summary>
    IReadOnlyList<Guid>? ListIds,
    /// <summary>
    /// Enlaces https a fotos (de la tienda o de cualquier web). Si se envía, el deseo queda
    /// exactamente con estas; si es null, se conservan las que tenía.
    /// </summary>
    IReadOnlyList<string>? ImageUrls = null,
    /// <summary>Clave de la categoría (minúsculas, números y guiones). Null = sin categoría.</summary>
    string? Category = null);

public static class WishSort
{
    public const string Newest = "newest";
    public const string Oldest = "oldest";
    public const string PriceAsc = "price_asc";
    public const string PriceDesc = "price_desc";
    public const string Priority = "priority";
    public const string Title = "title";
    /// <summary>Orden manual dentro de una lista (solo con ListId).</summary>
    public const string Manual = "manual";

    public static readonly string[] All = [Newest, Oldest, PriceAsc, PriceDesc, Priority, Title, Manual];
}

public sealed record WishQuery
{
    /// <summary>Si se indica, filtra los deseos de esa lista (tuya o de otro si puedes verla).</summary>
    public Guid? ListId { get; init; }
    /// <summary>Si es true, devuelve tus favoritos (solo los que sigues pudiendo ver).</summary>
    public bool? Favorites { get; init; }
    /// <summary>Si es true, devuelve los deseos de otros que vas a regalar tú (tus reservas).</summary>
    public bool? ReservedByMe { get; init; }
    public string? Q { get; init; }
    public decimal? MinPrice { get; init; }
    public decimal? MaxPrice { get; init; }
    public WishPriority? Priority { get; init; }
    public WishStatus? Status { get; init; }
    /// <summary>Etiquetas separadas por coma; basta con que coincida una.</summary>
    public string? Tags { get; init; }
    public string? Sort { get; init; }
    public int? Page { get; init; }
    public int? PageSize { get; init; }

    public int PageOrDefault => Page ?? 1;
    public int PageSizeOrDefault => PageSize ?? 20;
}

public sealed class WishUpsertValidator : AbstractValidator<WishUpsertRequest>
{
    public WishUpsertValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(120);
        RuleFor(x => x.Description).MaximumLength(2000);
        RuleFor(x => x.Notes).MaximumLength(500);
        RuleFor(x => x.Price).InclusiveBetween(0, 1_000_000).When(x => x.Price is not null);
        RuleFor(x => x.Currency).Matches("^[A-Za-z]{3}$").When(x => x.Currency is not null)
            .WithMessage("La moneda debe ser un código ISO de 3 letras (EUR, USD…).");
        RuleFor(x => x.Priority).IsInEnum().When(x => x.Priority is not null);
        RuleFor(x => x.Status).IsInEnum().When(x => x.Status is not null);
        RuleFor(x => x.Tags).Must(t => t!.Count <= 10).When(x => x.Tags is not null)
            .WithMessage("Máximo 10 etiquetas.");
        RuleForEach(x => x.Tags).NotEmpty().MaximumLength(30);
        RuleFor(x => x.Links).Must(l => l!.Count <= 10).When(x => x.Links is not null)
            .WithMessage("Máximo 10 enlaces.");
        RuleForEach(x => x.Links).ChildRules(link =>
        {
            link.RuleFor(l => l.Url).NotEmpty().MaximumLength(2048).Must(BeHttpUrl)
                .WithMessage("El enlace debe ser una URL http(s) válida.");
            link.RuleFor(l => l.Store).MaximumLength(60);
            link.RuleFor(l => l.Price).InclusiveBetween(0, 1_000_000).When(l => l.Price is not null);
        });
        RuleFor(x => x.ListIds).Must(l => l!.Count <= 50).When(x => x.ListIds is not null);
        RuleFor(x => x.ImageUrls).Must(l => l!.Count <= WishService.MaxImagesPerWish).When(x => x.ImageUrls is not null)
            .WithMessage($"Máximo {WishService.MaxImagesPerWish} imágenes.");
        // Solo https: evita contenido mixto en la web y enlaces raros (data:, javascript:, file:…).
        RuleFor(x => x.Category).MaximumLength(32).Matches("^[a-z0-9-]+$").When(x => !string.IsNullOrWhiteSpace(x.Category))
            .WithMessage("Categoría no válida.");
        RuleForEach(x => x.ImageUrls).NotEmpty().MaximumLength(2048).Must(BeHttpsUrl)
            .WithMessage("La imagen debe ser un enlace https válido.");
    }

    private static bool BeHttpsUrl(string url) =>
        Uri.TryCreate(url.Trim(), UriKind.Absolute, out var uri) && uri.Scheme == Uri.UriSchemeHttps && uri.Host.Length > 0;

    private static bool BeHttpUrl(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri) && (uri.Scheme == Uri.UriSchemeHttp || uri.Scheme == Uri.UriSchemeHttps);
}

public sealed class WishQueryValidator : AbstractValidator<WishQuery>
{
    public WishQueryValidator()
    {
        RuleFor(x => x.Q).MaximumLength(100);
        RuleFor(x => x.MinPrice).GreaterThanOrEqualTo(0).When(x => x.MinPrice is not null);
        RuleFor(x => x.MaxPrice).GreaterThanOrEqualTo(x => x.MinPrice ?? 0).When(x => x.MaxPrice is not null);
        RuleFor(x => x.Sort).Must(s => WishSort.All.Contains(s)).When(x => x.Sort is not null)
            .WithMessage($"Orden no válido. Usa: {string.Join(", ", WishSort.All)}.");
        RuleFor(x => x.Page).GreaterThanOrEqualTo(1).When(x => x.Page is not null);
        RuleFor(x => x.PageSize).InclusiveBetween(1, 50).When(x => x.PageSize is not null);
    }
}
