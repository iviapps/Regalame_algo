namespace MakeAWish.Domain.Entities;

/// <summary>Grupo de amigos del dueño ("Familia", "Trabajo"…) para usarlo en reglas de acceso.</summary>
public class Circle
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public User? Owner { get; set; }
    public string Name { get; set; } = "";
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<CircleMember> Members { get; set; } = [];
}

public class CircleMember
{
    public Guid CircleId { get; set; }
    public Circle? Circle { get; set; }
    public Guid UserId { get; set; }
    public User? Member { get; set; }
}
