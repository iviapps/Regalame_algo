using Amazon.Runtime;
using Amazon.S3;
using Amazon.S3.Model;
using MakeAWish.Application.Abstractions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace MakeAWish.Infrastructure.Storage;

public sealed class StorageOptions
{
    public const string Section = "Storage";

    /// <summary>Endpoint S3 (SeaweedFS en local, R2/S3 en producción).</summary>
    public string ServiceUrl { get; set; } = "";
    public string AccessKey { get; set; } = "";
    public string SecretKey { get; set; } = "";
    public string Bucket { get; set; } = "wish-images";
    /// <summary>URL base pública con la que el cliente descarga las imágenes.</summary>
    public string PublicUrl { get; set; } = "";
    /// <summary>Región de firma. En Cloudflare R2 es "auto".</summary>
    public string Region { get; set; } = "us-east-1";
    /// <summary>
    /// Crear el bucket al arrancar si no existe. Útil en local (SeaweedFS); en producción el bucket
    /// se crea en el panel y la clave solo tiene permiso sobre sus objetos, así que va a false.
    /// </summary>
    public bool AutoCreateBucket { get; set; } = true;

    public AmazonS3Client CreateClient() => new(
        new BasicAWSCredentials(AccessKey, SecretKey),
        new AmazonS3Config
        {
            ServiceURL = ServiceUrl,
            ForcePathStyle = true,
            AuthenticationRegion = Region,
            // Los servicios compatibles con S3 no siempre aceptan los checksums por defecto del SDK v4.
            RequestChecksumCalculation = RequestChecksumCalculation.WHEN_REQUIRED,
            ResponseChecksumValidation = ResponseChecksumValidation.WHEN_REQUIRED,
        });
}

/// <summary>Almacenamiento compatible con S3: sirve igual para SeaweedFS, Cloudflare R2 o AWS S3.</summary>
public sealed class S3FileStorage(IAmazonS3 client, IOptions<StorageOptions> options, ILogger<S3FileStorage> logger) : IFileStorage
{
    private readonly StorageOptions _options = options.Value;

    public async Task<string> UploadAsync(string key, Stream content, string contentType, CancellationToken ct = default)
    {
        await client.PutObjectAsync(new PutObjectRequest
        {
            BucketName = _options.Bucket,
            Key = key,
            InputStream = content,
            ContentType = contentType,
            AutoCloseStream = false,
        }, ct);
        return $"{_options.PublicUrl.TrimEnd('/')}/{key}";
    }

    public async Task DeleteAsync(string key, CancellationToken ct = default)
    {
        try
        {
            await client.DeleteObjectAsync(_options.Bucket, key, ct);
        }
        catch (AmazonS3Exception ex)
        {
            // Una imagen huérfana no debe romper el borrado del deseo.
            logger.LogWarning(ex, "No se pudo borrar {Key} del almacenamiento", key);
        }
    }
}
