using System.Security.Cryptography;
using FluentValidation;
using FluentValidation.Results;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Application.Invitations;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.PasswordResets;

public sealed record CreatePasswordResetRequest(string Username);
/// <summary>El código solo viaja una vez, en esta respuesta.</summary>
public sealed record CreatedPasswordResetDto(string Username, string DisplayName, DateTimeOffset ExpiresAt, string Code);
public sealed record CheckPasswordResetRequest(string Code);
public sealed record PasswordResetCheckDto(bool Valid, string? Message, string? Username);
public sealed record ResetPasswordRequest(string Code, string NewPassword);

public sealed class CreatePasswordResetValidator : AbstractValidator<CreatePasswordResetRequest>
{
    public CreatePasswordResetValidator() => RuleFor(x => x.Username).NotEmpty().MaximumLength(30);
}

public sealed class ResetPasswordValidator : AbstractValidator<ResetPasswordRequest>
{
    public ResetPasswordValidator()
    {
        RuleFor(x => x.Code).NotEmpty().MaximumLength(200);
        RuleFor(x => x.NewPassword).NotEmpty().MinimumLength(8).MaximumLength(128);
    }
}

/// <summary>
/// "He olvidado mi contraseña" sin email: el admin crea un enlace de un solo uso (1 hora)
/// para un usuario y se lo pasa por donde quiera. Al usarlo se cierran todas sus sesiones.
/// </summary>
public sealed class PasswordResetService(
    IAppDbContext db,
    ICurrentUser currentUser,
    IPasswordHasher hasher,
    TimeProvider clock,
    IValidator<CreatePasswordResetRequest> createValidator,
    IValidator<ResetPasswordRequest> resetValidator)
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(1);

    public static string? Problem(PasswordReset? r, DateTimeOffset now) => r switch
    {
        null => "El enlace no es válido. Revisa que esté completo.",
        { UsedAt: not null } => "Este enlace ya se usó. Pide otro al admin.",
        { RevokedAt: not null } => "Este enlace se anuló. Pide otro al admin.",
        _ when r.ExpiresAt <= now => "Este enlace ha caducado (duran 1 hora). Pide otro al admin.",
        _ => null,
    };

    public async Task<CreatedPasswordResetDto> CreateAsync(CreatePasswordResetRequest req, CancellationToken ct)
    {
        await createValidator.ValidateAndThrowAsync(req, ct);
        var adminId = currentUser.RequireUserId();
        if (!await db.Users.AnyAsync(u => u.Id == adminId && u.CanInvite, ct))
            throw new ForbiddenException("Solo el admin puede crear enlaces para cambiar la contraseña.");

        var username = req.Username.Trim().TrimStart('@').ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(u => u.Username == username, ct)
            ?? throw new NotFoundException("No hay ningún usuario con ese nombre.");

        // Solo un enlace vivo por usuario: los anteriores dejan de valer.
        var now = clock.GetUtcNow();
        await db.PasswordResets
            .Where(r => r.UserId == user.Id && r.UsedAt == null && r.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(r => r.RevokedAt, now), ct);

        var code = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        var reset = new PasswordReset
        {
            UserId = user.Id,
            CreatedById = adminId,
            CodeHash = InvitationService.Hash(code),
            CreatedAt = now,
            ExpiresAt = now.Add(Lifetime),
        };
        db.PasswordResets.Add(reset);
        await db.SaveChangesAsync(ct);
        return new CreatedPasswordResetDto(user.Username, user.DisplayName, reset.ExpiresAt, code);
    }

    /// <summary>Para la pantalla del enlace: avisa antes de escribir si ya no vale.</summary>
    public async Task<PasswordResetCheckDto> CheckAsync(CheckPasswordResetRequest req, CancellationToken ct)
    {
        var now = clock.GetUtcNow();
        if (string.IsNullOrWhiteSpace(req.Code) || req.Code.Length > 200) return new(false, Problem(null, now), null);
        var hash = InvitationService.Hash(req.Code);
        var reset = await db.PasswordResets.AsNoTracking().Include(r => r.User).FirstOrDefaultAsync(r => r.CodeHash == hash, ct);
        var problem = Problem(reset, now);
        return new(problem is null, problem, problem is null ? reset!.User?.Username : null);
    }

    public async Task ResetAsync(ResetPasswordRequest req, CancellationToken ct)
    {
        await resetValidator.ValidateAndThrowAsync(req, ct);
        static ValidationException InvalidCode(string message) =>
            new([new ValidationFailure(nameof(ResetPasswordRequest.Code), message)]);

        var now = clock.GetUtcNow();
        var hash = InvitationService.Hash(req.Code);
        var reset = await db.PasswordResets.Include(r => r.User).FirstOrDefaultAsync(r => r.CodeHash == hash, ct);
        if (Problem(reset, now) is { } problem) throw InvalidCode(problem);

        // Gastar el enlace de forma atómica: aunque se use dos veces a la vez, solo vale una.
        var claimed = await db.PasswordResets
            .Where(r => r.Id == reset!.Id && r.UsedAt == null && r.RevokedAt == null && r.ExpiresAt > now)
            .ExecuteUpdateAsync(s => s.SetProperty(r => r.UsedAt, now), ct);
        if (claimed == 0) throw InvalidCode("Este enlace ya se usó. Pide otro al admin.");

        var user = reset!.User!;
        user.PasswordHash = hasher.Hash(user, req.NewPassword);

        // Cerrar todas las sesiones abiertas: si alguien tenía la contraseña vieja, se queda fuera.
        await db.RefreshTokens
            .Where(t => t.UserId == user.Id && t.RevokedAt == null)
            .ExecuteUpdateAsync(s => s.SetProperty(t => t.RevokedAt, now), ct);

        await db.SaveChangesAsync(ct);
    }
}
