using MakeAWish.Application.Abstractions;
using MakeAWish.Infrastructure.Persistence;
using MakeAWish.Infrastructure.Security;
using MakeAWish.Infrastructure.Storage;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;

namespace MakeAWish.Infrastructure;

public static class DependencyInjection
{
    public static IServiceCollection AddInfrastructure(this IServiceCollection services, IConfiguration config)
    {
        var connectionString = PostgresConnectionString.Normalize(config.GetConnectionString("Default")
            ?? throw new InvalidOperationException("Falta ConnectionStrings:Default (variable ConnectionStrings__Default)."));

        services.AddDbContext<AppDbContext>(o => o.UseNpgsql(connectionString));
        services.AddScoped<IAppDbContext>(sp => sp.GetRequiredService<AppDbContext>());

        services.Configure<StorageOptions>(config.GetSection(StorageOptions.Section));
        services.AddSingleton<Amazon.S3.IAmazonS3>(sp =>
            sp.GetRequiredService<Microsoft.Extensions.Options.IOptions<StorageOptions>>().Value.CreateClient());
        services.AddSingleton<IFileStorage, S3FileStorage>();
        services.AddHostedService<StorageInitializer>();
        services.AddSingleton<IPasswordHasher, PasswordHasher>();
        services.AddSingleton<IUrlFetcher, SafeUrlFetcher>();
        return services;
    }
}
