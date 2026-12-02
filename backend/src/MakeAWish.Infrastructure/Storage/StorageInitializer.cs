using Amazon.S3;
using Amazon.S3.Util;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace MakeAWish.Infrastructure.Storage;

/// <summary>Crea el bucket de imágenes al arrancar si no existe (en local; en producción ya existirá).</summary>
public sealed class StorageInitializer(
    IAmazonS3 client,
    IOptions<StorageOptions> options,
    ILogger<StorageInitializer> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken ct)
    {
        if (!options.Value.AutoCreateBucket) return;
        var bucket = options.Value.Bucket;
        for (var attempt = 1; attempt <= 10 && !ct.IsCancellationRequested; attempt++)
        {
            try
            {
                if (!await AmazonS3Util.DoesS3BucketExistV2Async(client, bucket))
                {
                    await client.PutBucketAsync(bucket, ct);
                    logger.LogInformation("Bucket {Bucket} creado", bucket);
                }
                return;
            }
            catch (Exception ex) when (ex is not OperationCanceledException)
            {
                logger.LogWarning("Almacenamiento no disponible (intento {Attempt}/10): {Message}", attempt, ex.Message);
                await Task.Delay(TimeSpan.FromSeconds(3), ct);
            }
        }
    }
}
