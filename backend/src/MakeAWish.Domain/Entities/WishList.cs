namespace MakeAWish.Domain.Entities;

public enum ListVisibility
{
    /// <summary>Solo el dueño.</summary>
    Private = 0,
    /// <summary>Cualquier usuario de la app que te busque.</summary>
    Public = 1,
    /// <summary>Solo amigos aceptados.</summary>
    Friends = 2,
    /// <summary>Solo las personas o círculos permitidos (con exclusiones).</summary>
    Custom = 3,
}

public class WishList
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public User? Owner { get; set; }

    public string Title { get; set; } = "";
    public string? Description { get; set; }
    /// <summary>Navidad, Cumpleaños, Boda…</summary>
    public string? Occasion { get; set; }
    public DateOnly? EventDate { get; set; }
    public string? CoverImageUrl { get; set; }
    public ListVisibility Visibility { get; set; } = ListVisibility.Private;

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<WishListItem> Items { get; set; } = [];
    public List<ListAccessRule> AccessRules { get; set; } = [];
}

public class WishListItem
{
    public Guid WishListId { get; set; }
    public WishList? WishList { get; set; }
    public Guid WishId { get; set; }
    public Wish? Wish { get; set; }
    public int Position { get; set; }
    public DateTimeOffset AddedAt { get; set; } = DateTimeOffset.UtcNow;
}
