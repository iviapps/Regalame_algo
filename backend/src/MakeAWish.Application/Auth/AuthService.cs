using System.Security.Cryptography;
using System.Text;
using FluentValidation;
using FluentValidation.Results;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Auth;

public sealed class AuthService(
    IAppDbContext db,
    IPasswordHasher hasher,
    ITokenService tokens,
    ICurrentUser currentUser,
    TimeProvider clock,
    RegistrationOptions registration,
    IValidator<RegisterRequest> registerValidator,
    IValidator<LoginRequest> loginValidator,
    IValidator<UpdateProfileRequest> profileValidator)
{
    public async Task<AuthResponse> RegisterAsync(RegisterRequest req, CancellationToken ct)
    {
        await registerValidator.ValidateAndThrowAsync(req, ct);
        // Antes de mirar la base de datos: sin código válido no se revela si un email o usuario existe.
        if (!InviteCodeIsValid(req.InviteCode))
            throw new ValidationException([new ValidationFailure(nameof(RegisterRequest.InviteCode), "El código de invitación no es válido.")]);
        var email = req.Email.Trim().ToLowerInvariant();
        var username = req.Username.Trim().ToLowerInvariant();

        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            throw new ConflictException("Ese email ya está registrado.");
        if (await db.Users.AnyAsync(u => u.Username == username, ct))
            throw new ConflictException("Ese nombre de usuario ya existe.");

        var user = new User { Email = email, Username = username, DisplayName = req.DisplayName.Trim() };
        user.PasswordHash = hasher.Hash(user, req.Password);
        db.Users.Add(user);

        return await IssueTokensAsync(user, ct);
    }

    private bool InviteCodeIsValid(string? code)
    {
        if (registration.Open) return true;
        if (string.IsNullOrWhiteSpace(registration.InviteCode) || string.IsNullOrWhiteSpace(code)) return false;
        // Comparación en tiempo constante (sobre los hash, para que la longitud tampoco importe).
        return CryptographicOperations.FixedTimeEquals(
            SHA256.HashData(Encoding.UTF8.GetBytes(code.Trim())),
            SHA256.HashData(Encoding.UTF8.GetBytes(registration.InviteCode.Trim())));
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest req, CancellationToken ct)
    {
        await loginValidator.ValidateAndThrowAsync(req, ct);
        var login = req.Login.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Email == login || u.Username == login, ct);

        // Mismo mensaje para usuario inexistente y contraseña incorrecta: no revelamos qué cuentas existen.
        if (user is null || !hasher.Verify(user, req.Password))
            throw new UnauthorizedException("Usuario o contraseña incorrectos.");

        return await IssueTokensAsync(user, ct);
    }

    /// <summary>Rota el refresh token: el usado se revoca y se emite uno nuevo.</summary>
    public async Task<AuthResponse> RefreshAsync(RefreshRequest req, CancellationToken ct)
    {
        var now = clock.GetUtcNow();
        var hash = tokens.HashRefreshToken(req.RefreshToken ?? "");
        var stored = await db.RefreshTokens.Include(t => t.User)
            .FirstOrDefaultAsync(t => t.TokenHash == hash, ct);

        if (stored?.User is null)
            throw new UnauthorizedException("Sesión no válida.");

        if (!stored.IsActive(now))
        {
            // Reutilización de un token ya revocado: posible robo. Cerramos todas las sesiones.
            if (stored.RevokedAt is not null)
                await RevokeAllAsync(stored.UserId, now, ct);
            throw new UnauthorizedException("Sesión caducada.");
        }

        stored.RevokedAt = now;
        return await IssueTokensAsync(stored.User, ct);
    }

    public async Task LogoutAsync(RefreshRequest req, CancellationToken ct)
    {
        var hash = tokens.HashRefreshToken(req.RefreshToken ?? "");
        var stored = await db.RefreshTokens.FirstOrDefaultAsync(t => t.TokenHash == hash, ct);
        if (stored is { RevokedAt: null })
        {
            stored.RevokedAt = clock.GetUtcNow();
            await db.SaveChangesAsync(ct);
        }
    }

    public async Task<UserDto> MeAsync(CancellationToken ct)
    {
        var userId = currentUser.RequireUserId();
        var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new UnauthorizedException();
        return ToDto(user);
    }

    public async Task<UserDto> UpdateProfileAsync(UpdateProfileRequest req, CancellationToken ct)
    {
        await profileValidator.ValidateAndThrowAsync(req, ct);
        var userId = currentUser.RequireUserId();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Id == userId, ct)
            ?? throw new UnauthorizedException();
        if (req.DisplayName is not null) user.DisplayName = req.DisplayName.Trim();
        if (req.OnboardingCompleted is not null) user.OnboardingCompleted = req.OnboardingCompleted.Value;
        if (req.TourCompleted is not null) user.TourCompleted = req.TourCompleted.Value;
        await db.SaveChangesAsync(ct);
        return ToDto(user);
    }

    private async Task<AuthResponse> IssueTokensAsync(User user, CancellationToken ct)
    {
        var (access, expires) = tokens.CreateAccessToken(user);
        var refresh = tokens.GenerateRefreshToken();
        db.RefreshTokens.Add(new RefreshToken
        {
            UserId = user.Id,
            TokenHash = tokens.HashRefreshToken(refresh),
            ExpiresAt = clock.GetUtcNow().Add(tokens.RefreshTokenLifetime),
        });
        await db.SaveChangesAsync(ct);
        return new AuthResponse(access, expires, refresh, ToDto(user));
    }

    private async Task RevokeAllAsync(Guid userId, DateTimeOffset now, CancellationToken ct)
    {
        var active = await db.RefreshTokens.Where(t => t.UserId == userId && t.RevokedAt == null).ToListAsync(ct);
        foreach (var t in active) t.RevokedAt = now;
        await db.SaveChangesAsync(ct);
    }

    internal static UserDto ToDto(User u) =>
        new(u.Id, u.Username, u.DisplayName, u.Email, u.AvatarUrl, u.OnboardingCompleted, u.TourCompleted);
}
