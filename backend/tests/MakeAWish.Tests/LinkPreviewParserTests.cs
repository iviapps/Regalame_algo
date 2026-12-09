using System.Net;
using MakeAWish.Application.Wishes;
using MakeAWish.Infrastructure.Security;

namespace MakeAWish.Tests;

public class LinkPreviewParserTests
{
    private static readonly Uri Page = new("https://www.tienda.es/producto/zapatillas");

    [Fact]
    public void Reads_open_graph_title_image_price_and_store()
    {
        const string html = """
            <html><head>
              <meta property="og:title" content="Zapatillas &amp; más">
              <meta content="https://cdn.tienda.es/img.jpg" property="og:image">
              <meta property="product:price:amount" content="89,90">
              <meta property="product:price:currency" content="eur">
              <meta property="og:site_name" content="Tienda">
            </head></html>
            """;

        var preview = LinkPreviewParser.Parse(html, Page);

        Assert.Equal("Zapatillas & más", preview.Title);
        Assert.Equal("https://cdn.tienda.es/img.jpg", preview.ImageUrl);
        Assert.Equal(89.90m, preview.Price);
        Assert.Equal("EUR", preview.Currency);
        Assert.Equal("Tienda", preview.Store);
    }

    [Fact]
    public void Falls_back_to_title_tag_and_host_without_www()
    {
        var preview = LinkPreviewParser.Parse("<title>  Gorro   azul </title>", Page);

        Assert.Equal("Gorro azul", preview.Title);
        Assert.Equal("tienda.es", preview.Store);
        Assert.Null(preview.Price);
    }

    [Fact]
    public void Resolves_relative_image_against_the_page()
    {
        var preview = LinkPreviewParser.Parse("""<meta property="og:image" content="/fotos/1.jpg">""", Page);

        Assert.Equal("https://www.tienda.es/fotos/1.jpg", preview.ImageUrl);
    }

    [Fact]
    public void Rejects_non_http_images()
    {
        var preview = LinkPreviewParser.Parse("""<meta property="og:image" content="javascript:alert(1)">""", Page);

        Assert.Null(preview.ImageUrl);
    }

    [Fact]
    public void Reads_price_from_json_ld_offer()
    {
        const string html = """
            <script type="application/ld+json">
            {"@type":"Product","name":"Reloj","offers":{"@type":"Offer","price":"1299.00","priceCurrency":"USD"}}
            </script>
            """;

        var preview = LinkPreviewParser.Parse(html, Page);

        Assert.Equal(1299.00m, preview.Price);
        Assert.Equal("USD", preview.Currency);
    }

    [Fact]
    public void Ignores_broken_json_ld()
    {
        var preview = LinkPreviewParser.Parse("<script type=\"application/ld+json\">{ no json</script>", Page);

        Assert.Null(preview.Price);
    }

    [Theory]
    [InlineData("1299", 1299)]
    [InlineData("12,99", 12.99)]
    [InlineData("1.299,99", 1299.99)]
    [InlineData("1,299.99", 1299.99)]
    [InlineData("1,299", 1299)]
    [InlineData("24.90 €", 24.90)]
    public void Parses_european_and_english_prices(string raw, decimal expected)
    {
        var preview = LinkPreviewParser.Parse($"""<meta property="product:price:amount" content="{raw}">""", Page);

        Assert.Equal(expected, preview.Price);
    }

    [Theory]
    [InlineData("0")]
    [InlineData("-5")]
    [InlineData("9999999999")]
    [InlineData("gratis")]
    public void Discards_implausible_prices(string raw)
    {
        var preview = LinkPreviewParser.Parse($"""<meta property="product:price:amount" content="{raw}">""", Page);

        if (raw == "0") Assert.Equal(0m, preview.Price);
        else Assert.Null(preview.Price);
    }

    [Fact]
    public void Truncates_long_titles()
    {
        var longTitle = new string('x', 300);
        var preview = LinkPreviewParser.Parse($"""<meta property="og:title" content="{longTitle}">""", Page);

        Assert.Equal(120, preview.Title!.Length);
    }

    [Theory]
    [InlineData("127.0.0.1")]
    [InlineData("10.1.2.3")]
    [InlineData("172.16.0.5")]
    [InlineData("192.168.1.10")]
    [InlineData("169.254.169.254")]   // metadatos de nube
    [InlineData("100.64.0.1")]        // CGNAT
    [InlineData("0.0.0.0")]
    [InlineData("::1")]
    [InlineData("fc00::1")]
    [InlineData("fe80::1")]
    [InlineData("::ffff:127.0.0.1")]  // IPv4 mapeada a loopback
    public void Blocks_internal_addresses(string ip) =>
        Assert.False(SafeUrlFetcher.IsPublicAddress(IPAddress.Parse(ip)));

    [Theory]
    [InlineData("8.8.8.8")]
    [InlineData("93.184.216.34")]
    [InlineData("172.32.0.1")]        // fuera del rango privado 172.16/12
    [InlineData("2606:4700:4700::1111")]
    public void Allows_public_addresses(string ip) =>
        Assert.True(SafeUrlFetcher.IsPublicAddress(IPAddress.Parse(ip)));

    [Fact]
    public void Takes_the_product_image_from_json_ld_when_there_is_no_open_graph()
    {
        const string html = """
            <html><head><title>Camiseta</title>
            <script type="application/ld+json">
              {"@type":"Product","name":"Camiseta","image":["http://cdn.tienda.es/camiseta.jpg"],"offers":{"price":"19.99","priceCurrency":"EUR"}}
            </script></head></html>
            """;

        var preview = LinkPreviewParser.Parse(html, Page);

        // Se pasa a https: la app solo muestra fotos https.
        Assert.Equal("https://cdn.tienda.es/camiseta.jpg", preview.ImageUrl);
    }

    [Fact]
    public void Falls_back_to_link_image_src()
    {
        const string html = """<html><head><link rel="image_src" href="/fotos/1.jpg"></head></html>""";

        var preview = LinkPreviewParser.Parse(html, Page);

        Assert.Equal("https://www.tienda.es/fotos/1.jpg", preview.ImageUrl);
    }
}
