using System.Net;
using System.Net.Sockets;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;

namespace MakeAWish.Infrastructure.Security;

/// <summary>
/// Descarga URLs que el usuario pega (para rellenar deseos). Protecciones:
///  - Solo http/https.
///  - La IP se comprueba AL CONECTAR, no solo al validar la URL: así se bloquean DNS que apuntan
///    a red interna, redirecciones a IPs privadas y "DNS rebinding".
///  - Sin proxy del sistema (el proxy resolvería el destino por nosotros).
///  - Redirecciones manuales (máximo 3), cada una revalidada.
///  - Tiempo y tamaño limitados.
/// </summary>
public sealed class SafeUrlFetcher : IUrlFetcher
{
    private const int MaxRedirects = 3;
    private const string UserAgent = "MakeAWishBot/1.0 (+enlaces para rellenar deseos)";

    private static readonly HttpClient Client = new(new SocketsHttpHandler
    {
        AllowAutoRedirect = false,
        UseProxy = false,
        ConnectTimeout = TimeSpan.FromSeconds(5),
        PooledConnectionLifetime = TimeSpan.FromMinutes(2),
        ConnectCallback = ConnectPublicOnlyAsync,
    })
    {
        Timeout = TimeSpan.FromSeconds(10),
    };

    public async Task<FetchedUrl> FetchAsync(Uri url, long maxBytes, CancellationToken ct = default)
    {
        var current = url;
        for (var hop = 0; ; hop++)
        {
            if (!IsHttp(current)) throw Bad("Solo se admiten enlaces http(s).");

            using var request = new HttpRequestMessage(HttpMethod.Get, current);
            request.Headers.UserAgent.ParseAdd(UserAgent);
            request.Headers.Accept.ParseAdd("text/html,image/*;q=0.9,*/*;q=0.5");

            HttpResponseMessage response;
            try
            {
                response = await Client.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, ct);
            }
            catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or InvalidOperationException)
            {
                throw Bad("No pudimos acceder a ese enlace.");
            }

            using (response)
            {
                var status = (int)response.StatusCode;
                if (status is >= 300 and < 400 && response.Headers.Location is { } location)
                {
                    if (hop >= MaxRedirects) throw Bad("Demasiadas redirecciones en el enlace.");
                    current = new Uri(current, location);
                    continue;
                }

                if (!response.IsSuccessStatusCode) throw Bad("La página no está disponible.");
                if (response.Content.Headers.ContentLength is { } length && length > maxBytes)
                    throw Bad("El contenido del enlace es demasiado grande.");

                await using var stream = await response.Content.ReadAsStreamAsync(ct);
                var body = await ReadLimitedAsync(stream, maxBytes, ct);
                return new FetchedUrl(current, response.Content.Headers.ContentType?.MediaType, body);
            }
        }
    }

    /// <summary>Solo IPs públicas. Usado al conectar, y expuesto para las pruebas.</summary>
    public static bool IsPublicAddress(IPAddress ip)
    {
        if (ip.IsIPv4MappedToIPv6) ip = ip.MapToIPv4();

        if (ip.AddressFamily == AddressFamily.InterNetworkV6)
        {
            if (IPAddress.IsLoopback(ip) || ip.Equals(IPAddress.IPv6Any) || ip.Equals(IPAddress.IPv6None)) return false;
            var b6 = ip.GetAddressBytes();
            if (b6[0] == 0xFF) return false;                           // multicast ff00::/8
            if (b6[0] == 0xFE && (b6[1] & 0xC0) == 0x80) return false; // link-local fe80::/10
            if ((b6[0] & 0xFE) == 0xFC) return false;                  // únicas locales fc00::/7
            return true;
        }

        var b = ip.GetAddressBytes();
        if (b[0] is 0 or 10 or 127) return false;                         // "este", privada, loopback
        if (b[0] == 169 && b[1] == 254) return false;                     // link-local
        if (b[0] == 172 && b[1] is >= 16 and <= 31) return false;         // privada
        if (b[0] == 192 && b[1] == 168) return false;                     // privada
        if (b[0] == 100 && b[1] is >= 64 and <= 127) return false;        // CGNAT
        if (b[0] == 192 && b[1] == 0 && b[2] == 0) return false;          // reservada IETF
        if (b[0] == 198 && b[1] is 18 or 19) return false;                // benchmarking
        if (b[0] >= 224) return false;                                    // multicast y reservada
        return true;
    }

    private static async ValueTask<Stream> ConnectPublicOnlyAsync(SocketsHttpConnectionContext context, CancellationToken ct)
    {
        var host = context.DnsEndPoint.Host;
        var port = context.DnsEndPoint.Port;

        IPAddress[] addresses = IPAddress.TryParse(host, out var literal)
            ? [literal]
            : await Dns.GetHostAddressesAsync(host, ct);

        foreach (var address in addresses.Where(IsPublicAddress))
        {
            var socket = new Socket(address.AddressFamily, SocketType.Stream, ProtocolType.Tcp) { NoDelay = true };
            try
            {
                await socket.ConnectAsync(new IPEndPoint(address, port), ct);
                return new NetworkStream(socket, ownsSocket: true);
            }
            catch (SocketException)
            {
                socket.Dispose();
            }
        }

        throw new HttpRequestException("Destino no permitido o inaccesible.");
    }

    private static async Task<byte[]> ReadLimitedAsync(Stream stream, long maxBytes, CancellationToken ct)
    {
        using var buffer = new MemoryStream();
        var chunk = new byte[16 * 1024];
        int read;
        while ((read = await stream.ReadAsync(chunk, ct)) > 0)
        {
            if (buffer.Length + read > maxBytes) throw Bad("El contenido del enlace es demasiado grande.");
            buffer.Write(chunk, 0, read);
        }
        return buffer.ToArray();
    }

    private static bool IsHttp(Uri uri) => uri.Scheme is "http" or "https";

    private static BadRequestException Bad(string message) => new(message);
}
