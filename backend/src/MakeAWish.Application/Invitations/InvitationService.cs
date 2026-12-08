using System.Security.Cryptography;
using System.Text;
using FluentValidation;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Invitations;

public sealed record CreateInvitationRequest(string? Note);
public sealed record CheckInvitationRequest(string Code);
/// <summary>Estado de un enlace para quien lo abre: si no vale, el motivo.</summary>
public sealed record InvitationCheckDto(bool Valid, string? Message);
public sealed record InvitationDto(Guid Id, string? Note, DateTimeOffset CreatedAt, DateTimeOffset ExpiresAt, string Status, string? UsedByUsername);
/// <summary>El código solo viaja una vez, en esta respuesta.</summary>
public sealed record CreatedInvitationDto(InvitationDto Invitation, string Code);

public sealed class CreateInvitationValidator : AbstractValidator<CreateInvitationRequest>
{
    public CreateInvitationValidator() => RuleFor(x => x.Note).MaximumLength(60);
}

public sealed class InvitationService(IAppDbContext db, ICurrentUser currentUser, TimeProvider clock, IValidator<CreateInvitationRequest> validator)
{
    public static readonly TimeSpan Lifetime = TimeSpan.FromHours(1);
    public const int MaxPending = 20;

    public static string Hash(string code) =>
        Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(code.Trim())));

    /// <summary>Por qué una invitación no sirve, o null si sirve.</summary>
    public static string? Problem(Invitation? i, DateTimeOffset now) => i switch
    {
        null => "La invitación no es válida. Revisa que el enlace esté completo.",
        { UsedAt: not null } => "Esta invitación ya se usó. Pide otra a quien te invitó.",
        { RevokedAt: not null } => "Esta invitación se anuló. Pide otra a quien te invitó.",
        _ when i.ExpiresAt <= now => "Esta invitación ha caducado (duran 1 hora). Pide otra a quien te invitó.",
        _ => null,
    };

    /// <summary>Para la pantalla de registro: avisa antes de rellenar el formulario si el enlace ya no vale.</summary>
    public async Task<InvitationCheckDto> CheckAsync(CheckInvitationRequest req, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(req.Code) || req.Code.Length > 200) return new(false, Problem(null, clock.GetUtcNow()));
        var hash = Hash(req.Code);
        var invitation = await db.Invitations.AsNoTracking().FirstOrDefaultAsync(i => i.CodeHash == hash, ct);
        var problem = Problem(invitation, clock.GetUtcNow());
        return new(problem is null, problem);
    }

    public async Task<IReadOnlyList<InvitationDto>> GetMineAsync(CancellationToken ct)
    {
        var userId = await RequireInviterAsync(ct);
        var now = clock.GetUtcNow();
        var items = await db.Invitations.AsNoTracking()
            .Where(i => i.InviterId == userId)
            .OrderByDescending(i => i.CreatedAt)
            .Take(100)
            .Select(i => new { i, UsedBy = i.UsedBy != null ? i.UsedBy.Username : null })
            .ToListAsync(ct);
        return items.Select(x => ToDto(x.i, x.UsedBy, now)).ToList();
    }

    public async Task<CreatedInvitationDto> CreateAsync(CreateInvitationRequest req, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(req, ct);
        var userId = await RequireInviterAsync(ct);
        var now = clock.GetUtcNow();
        var pending = await db.Invitations.CountAsync(i => i.InviterId == userId && i.UsedAt == null && i.RevokedAt == null && i.ExpiresAt > now, ct);
        if (pending >= MaxPending)
            throw new BadRequestException($"Tienes {MaxPending} invitaciones pendientes. Anula alguna antes de crear otra.");

        // 24 bytes aleatorios = 192 bits: imposible de adivinar.
        var code = Convert.ToBase64String(RandomNumberGenerator.GetBytes(24)).TrimEnd('=').Replace('+', '-').Replace('/', '_');
        var invitation = new Invitation
        {
            InviterId = userId,
            CodeHash = Hash(code),
            Note = string.IsNullOrWhiteSpace(req.Note) ? null : req.Note.Trim(),
            CreatedAt = now,
            ExpiresAt = now.Add(Lifetime),
        };
        db.Invitations.Add(invitation);
        await db.SaveChangesAsync(ct);
        return new CreatedInvitationDto(ToDto(invitation, null, now), code);
    }

    public async Task RevokeAsync(Guid id, CancellationToken ct)
    {
        var userId = await RequireInviterAsync(ct);
        var invitation = await db.Invitations.FirstOrDefaultAsync(i => i.Id == id && i.InviterId == userId, ct)
            ?? throw new NotFoundException("Invitación no encontrada.");
        if (invitation.UsedAt is not null) throw new BadRequestException("Esa invitación ya se usó.");
        invitation.RevokedAt ??= clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
    }

    private async Task<Guid> RequireInviterAsync(CancellationToken ct)
    {
        var userId = currentUser.RequireUserId();
        if (!await db.Users.AnyAsync(u => u.Id == userId && u.CanInvite, ct))
            throw new ForbiddenException("No puedes invitar a nadie.");
        return userId;
    }

    private static InvitationDto ToDto(Invitation i, string? usedBy, DateTimeOffset now) => new(
        i.Id, i.Note, i.CreatedAt, i.ExpiresAt,
        i.UsedAt is not null ? "used" : i.RevokedAt is not null ? "revoked" : i.ExpiresAt <= now ? "expired" : "pending",
        usedBy);
}
