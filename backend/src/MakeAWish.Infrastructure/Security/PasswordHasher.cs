using MakeAWish.Domain.Entities;
using Microsoft.AspNetCore.Identity;

namespace MakeAWish.Infrastructure.Security;

/// <summary>PBKDF2 (HMAC-SHA512, 100k iteraciones) de ASP.NET Core Identity.</summary>
public sealed class PasswordHasher : Application.Abstractions.IPasswordHasher
{
    private readonly PasswordHasher<User> _inner = new();

    public string Hash(User user, string password) => _inner.HashPassword(user, password);

    public bool Verify(User user, string password) =>
        _inner.VerifyHashedPassword(user, user.PasswordHash, password) != PasswordVerificationResult.Failed;
}
