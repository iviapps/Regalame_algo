namespace MakeAWish.Domain.Entities;

/// <summary>
/// Invitación personal para crear cuenta: sirve una sola vez y caduca.
/// Solo se guarda el hash del código; el código en claro solo lo ve quien la crea, al crearla.
/// </summary>
public class Invitation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid InviterId { get; set; }
    public User? Inviter { get; set; }
    /// <summary>SHA-256 (hex) del código.</summary>
    public string CodeHash { get; set; } = "";
    /// <summary>Para quién es (solo para que el que invita se aclare), opcional.</summary>
    public string? Note { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
    public Guid? UsedById { get; set; }
    public User? UsedBy { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
}
