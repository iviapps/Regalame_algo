namespace MakeAWish.Domain.Entities;

public enum WishPriority { Low = 0, Medium = 1, High = 2 }

public enum WishStatus { Wished = 0, Received = 1, Archived = 2 }

/// <summary>
/// Un deseo pertenece a su dueño; las listas solo lo agrupan, así que el mismo
/// deseo puede estar en varias listas a la vez.
/// </summary>
public class Wish
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid OwnerId { get; set; }
    public User? Owner { get; set; }

    public string Title { get; set; } = "";
    public string? Description { get; set; }
    /// <summary>Talla, color, modelo… lo que ayude a acertar.</summary>
    public string? Notes { get; set; }
    public decimal? Price { get; set; }
    public string Currency { get; set; } = "EUR";
    public WishPriority Priority { get; set; } = WishPriority.Medium;
    public WishStatus Status { get; set; } = WishStatus.Wished;
    public List<string> Tags { get; set; } = [];
    /// <summary>
    /// Categoría (tecnologia, maquillaje, ropa…). La app la usa para dibujar un icono cuando el deseo no tiene foto.
    /// El catálogo vive en el cliente; aquí solo se guarda la clave.
    /// </summary>
    public string? Category { get; set; }

    public DateTimeOffset CreatedAt { get; set; } = DateTimeOffset.UtcNow;
    public DateTimeOffset UpdatedAt { get; set; } = DateTimeOffset.UtcNow;

    public List<WishLink> Links { get; set; } = [];
    public List<WishImage> Images { get; set; } = [];
    public List<WishListItem> ListItems { get; set; } = [];
}

public class WishLink
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WishId { get; set; }
    public string Url { get; set; } = "";
    public string? Store { get; set; }
    public decimal? Price { get; set; }
    public int Position { get; set; }
}

public class WishImage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WishId { get; set; }
    /// <summary>Enlace https a la foto (de la tienda o de cualquier web); la app no aloja archivos.</summary>
    public string Url { get; set; } = "";
    public int Position { get; set; }
}
