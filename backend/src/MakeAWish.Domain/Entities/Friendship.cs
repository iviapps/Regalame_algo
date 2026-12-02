namespace MakeAWish.Domain.Entities;

public enum FriendshipStatus { Pending = 0, Accepted = 1 }

/// <summary>
/// Relación entre dos usuarios. Una solicitud es una fila Pending; al aceptarla pasa a Accepted.
/// Solo existe una fila por par de usuarios (la comprueba la capa de aplicación).
/// </summary>
public class Friendship
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid RequesterId { get; set; }
    public User? Requester { get; set; }
    public Guid AddresseeId { get; set; }
    public User? Addressee { get; set; }
    public FriendshipStatus Status { get; set; } = FriendshipStatus.Pending;
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset? RespondedAt { get; set; }
}
