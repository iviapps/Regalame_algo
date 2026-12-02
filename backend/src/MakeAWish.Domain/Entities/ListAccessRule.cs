namespace MakeAWish.Domain.Entities;

public enum AccessEffect
{
    /// <summary>Permite ver la lista (solo tiene efecto con visibilidad Personalizada).</summary>
    Allow = 0,
    /// <summary>Bloquea la lista para esa persona o círculo; gana a cualquier otra regla.</summary>
    Deny = 1,
}

/// <summary>
/// Regla de una lista para un usuario concreto o para un círculo. Exactamente uno de
/// SubjectUserId / SubjectCircleId debe estar informado (restricción en la base de datos).
/// </summary>
public class ListAccessRule
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WishListId { get; set; }
    public WishList? WishList { get; set; }
    public AccessEffect Effect { get; set; }

    public Guid? SubjectUserId { get; set; }
    public User? SubjectUser { get; set; }
    public Guid? SubjectCircleId { get; set; }
    public Circle? SubjectCircle { get; set; }
}
