namespace MakeAWish.Domain.Entities;

/// <summary>
/// "Lo regalo yo": una persona que puede ver el deseo lo reserva. Un deseo tiene como máximo
/// una reserva. El dueño del deseo NUNCA debe poder leerla: ninguna respuesta dirigida al dueño la incluye.
/// </summary>
public class WishReservation
{
    /// <summary>Clave primaria: impide dos reservas sobre el mismo deseo, aunque haya dos peticiones a la vez.</summary>
    public Guid WishId { get; set; }
    public Wish? Wish { get; set; }
    public Guid UserId { get; set; }
    public User? User { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}

/// <summary>Deseo guardado por un usuario (suyo o de otra persona a la que puede ver).</summary>
public class WishFavorite
{
    public Guid UserId { get; set; }
    public User? User { get; set; }
    public Guid WishId { get; set; }
    public Wish? Wish { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
}
