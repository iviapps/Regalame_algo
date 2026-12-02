using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Abstractions;

public interface IAppDbContext
{
    DbSet<User> Users { get; }
    DbSet<Wish> Wishes { get; }
    DbSet<WishLink> WishLinks { get; }
    DbSet<WishImage> WishImages { get; }
    DbSet<WishList> WishLists { get; }
    DbSet<WishListItem> WishListItems { get; }
    DbSet<ListAccessRule> ListAccessRules { get; }
    DbSet<Friendship> Friendships { get; }
    DbSet<Circle> Circles { get; }
    DbSet<CircleMember> CircleMembers { get; }
    DbSet<WishReservation> WishReservations { get; }
    DbSet<WishFavorite> WishFavorites { get; }
    DbSet<RefreshToken> RefreshTokens { get; }
    Task<int> SaveChangesAsync(CancellationToken ct = default);
}

public interface ICurrentUser
{
    Guid? UserId { get; }
}

public interface IPasswordHasher
{
    string Hash(User user, string password);
    bool Verify(User user, string password);
}

public interface ITokenService
{
    (string Token, DateTimeOffset ExpiresAt) CreateAccessToken(User user);
    string GenerateRefreshToken();
    string HashRefreshToken(string token);
    TimeSpan RefreshTokenLifetime { get; }
}

/// <summary>Descarga contenido de una URL externa de forma segura (la implementación bloquea destinos internos).</summary>
public interface IUrlFetcher
{
    /// <exception cref="MakeAWish.Application.Common.BadRequestException">Si la URL no es segura, falla o supera el tamaño.</exception>
    Task<FetchedUrl> FetchAsync(Uri url, long maxBytes, CancellationToken ct = default);
}

public sealed record FetchedUrl(Uri FinalUrl, string? ContentType, byte[] Body);

public interface IFileStorage
{
    /// <summary>Sube el archivo y devuelve su URL pública.</summary>
    Task<string> UploadAsync(string key, Stream content, string contentType, CancellationToken ct = default);
    Task DeleteAsync(string key, CancellationToken ct = default);
}
