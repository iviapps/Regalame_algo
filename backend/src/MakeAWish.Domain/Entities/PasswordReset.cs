namespace MakeAWish.Domain.Entities;

/// <summary>
/// Enlace para poner una contraseña nueva, creado por el admin para un usuario concreto.
/// Sirve una sola vez y caduca. Solo se guarda el hash del código.
/// </summary>
public class PasswordReset
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public User? User { get; set; }
    public Guid CreatedById { get; set; }
    /// <summary>SHA-256 (hex) del código.</summary>
    public string CodeHash { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset ExpiresAt { get; set; }
    public DateTimeOffset? UsedAt { get; set; }
    public DateTimeOffset? RevokedAt { get; set; }
}
