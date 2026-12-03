namespace MakeAWish.Domain.Entities;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    /// <summary>Nombre público único (@usuario), siempre en minúsculas.</summary>
    public string Username { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string? AvatarUrl { get; set; }
    /// <summary>Si ya vio (o saltó) el tutorial de bienvenida.</summary>
    public bool OnboardingCompleted { get; set; }
    /// <summary>Si ya hizo (o saltó) el recorrido con indicaciones sobre la interfaz.</summary>
    public bool TourCompleted { get; set; }
    /// <summary>Puede crear invitaciones. Lo tiene la cuenta creada con el código maestro.</summary>
    public bool CanInvite { get; set; }
    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<Wish> Wishes { get; set; } = [];
    public List<WishList> Lists { get; set; } = [];
}
