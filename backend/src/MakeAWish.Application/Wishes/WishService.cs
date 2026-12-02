using FluentValidation;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Application.Lists;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Wishes;

public sealed class WishService(
    IAppDbContext db,
    ICurrentUser currentUser,
    IFileStorage storage,
    IUrlFetcher fetcher,
    TimeProvider clock,
    IValidator<WishUpsertRequest> upsertValidator,
    IValidator<WishQuery> queryValidator)
{
    public const int MaxImagesPerWish = 8;
    public const long MaxImageBytes = 5 * 1024 * 1024;

    public async Task<PagedResult<WishDto>> SearchAsync(WishQuery query, CancellationToken ct)
    {
        await queryValidator.ValidateAndThrowAsync(query, ct);
        var viewerId = currentUser.RequireUserId();
        var isOwnerView = true;

        IQueryable<Wish> wishes;
        if (query.Favorites == true)
        {
            var friendIds = await FriendLookup.AcceptedFriendIdsAsync(db, viewerId, ct);
            // Filtrar por Where (no Select) para poder seguir incluyendo enlaces e imágenes.
            wishes = db.Wishes
                .Where(w => db.WishFavorites.Any(f => f.UserId == viewerId && f.WishId == w.Id))
                .Where(WishAccess.Visible(db, viewerId, friendIds));
        }
        else if (query.ListId is { } listId)
        {
            var friendIds = await FriendLookup.AcceptedFriendIdsAsync(db, viewerId, ct);
            var list = await db.WishLists.AsNoTracking()
                .Where(l => l.Id == listId)
                .Where(ListAccess.VisibleTo(viewerId, friendIds))
                .Select(l => new { l.OwnerId })
                .FirstOrDefaultAsync(ct);
            // 404 también si no puedes verla: no revelamos que existe.
            if (list is null) throw new NotFoundException("Lista no encontrada.");

            isOwnerView = list.OwnerId == viewerId;
            wishes = db.Wishes.Where(w => w.ListItems.Any(i => i.WishListId == listId));
            if (!isOwnerView) wishes = wishes.Where(w => w.Status != WishStatus.Archived);
        }
        else
        {
            wishes = db.Wishes.Where(w => w.OwnerId == viewerId);
        }

        wishes = ApplyFilters(wishes, query);
        wishes = ApplySort(wishes, query.Sort, query.ListId);

        var (pageNumber, pageSize) = (query.PageOrDefault, query.PageSizeOrDefault);
        var total = await wishes.CountAsync(ct);
        var page = await WithDetails(wishes)
            .Skip((pageNumber - 1) * pageSize)
            .Take(pageSize)
            .ToListAsync(ct);

        var states = await ViewerStatesAsync(viewerId, page.Where(w => w.OwnerId != viewerId).Select(w => w.Id).ToArray(), ct);
        return new PagedResult<WishDto>(
            page.Select(w => ToDto(w, viewerId, w.OwnerId == viewerId ? null : states[w.Id])).ToList(),
            pageNumber, pageSize, total);
    }

    public async Task<WishDto> GetAsync(Guid id, CancellationToken ct)
    {
        var viewerId = currentUser.RequireUserId();
        var friendIds = await FriendLookup.AcceptedFriendIdsAsync(db, viewerId, ct);

        var wish = await WithDetails(db.Wishes)
            .Where(w => w.Id == id)
            .Where(WishAccess.Visible(db, viewerId, friendIds))
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Deseo no encontrado.");

        var states = wish.OwnerId == viewerId ? null : await ViewerStatesAsync(viewerId, [wish.Id], ct);
        return ToDto(wish, viewerId, states?[wish.Id]);
    }

    public async Task<WishDto> CreateAsync(WishUpsertRequest req, CancellationToken ct)
    {
        await upsertValidator.ValidateAndThrowAsync(req, ct);
        var ownerId = currentUser.RequireUserId();

        var wish = new Wish { OwnerId = ownerId };
        Apply(wish, req);
        db.Wishes.Add(wish);
        if (req.ListIds is not null) await SyncListsAsync(wish, req.ListIds, ct);

        await db.SaveChangesAsync(ct);
        return await GetAsync(wish.Id, ct);
    }

    public async Task<WishDto> UpdateAsync(Guid id, WishUpsertRequest req, CancellationToken ct)
    {
        await upsertValidator.ValidateAndThrowAsync(req, ct);
        var wish = await LoadOwnedAsync(id, ct, includeDetails: true);

        db.WishLinks.RemoveRange(wish.Links);
        wish.Links.Clear();
        Apply(wish, req);
        wish.UpdatedAt = clock.GetUtcNow();
        if (req.ListIds is not null) await SyncListsAsync(wish, req.ListIds, ct);

        await db.SaveChangesAsync(ct);
        return await GetAsync(wish.Id, ct);
    }

    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var wish = await LoadOwnedAsync(id, ct, includeDetails: true);
        var keys = wish.Images.Select(i => i.StorageKey).ToList();

        db.Wishes.Remove(wish);
        await db.SaveChangesAsync(ct);

        foreach (var key in keys) await storage.DeleteAsync(key, ct);
    }

    public async Task<WishImageDto> AddImageAsync(Guid wishId, Stream content, string? contentType, long length, CancellationToken ct)
    {
        var wish = await LoadOwnedAsync(wishId, ct, includeDetails: true);
        if (wish.Images.Count >= MaxImagesPerWish)
            throw new BadRequestException($"Máximo {MaxImagesPerWish} imágenes por deseo.");
        if (length <= 0 || length > MaxImageBytes)
            throw new BadRequestException("La imagen debe pesar como máximo 5 MB.");

        using var buffer = new MemoryStream();
        await content.CopyToAsync(buffer, ct);
        if (buffer.Length > MaxImageBytes)
            throw new BadRequestException("La imagen debe pesar como máximo 5 MB.");

        return await StoreImageAsync(wish, buffer.ToArray(), ct);
    }

    /// <summary>Descarga la foto de un enlace (p. ej. la que ofrece la tienda) y la guarda en el deseo.</summary>
    public async Task<WishImageDto> AddImageFromUrlAsync(Guid wishId, string url, CancellationToken ct)
    {
        var wish = await LoadOwnedAsync(wishId, ct, includeDetails: true);
        if (wish.Images.Count >= MaxImagesPerWish)
            throw new BadRequestException($"Máximo {MaxImagesPerWish} imágenes por deseo.");

        if (!Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme is not ("http" or "https"))
            throw new BadRequestException("El enlace debe ser una URL http(s) válida.");

        var fetched = await fetcher.FetchAsync(uri, MaxImageBytes, ct);
        return await StoreImageAsync(wish, fetched.Body, ct);
    }

    private async Task<WishImageDto> StoreImageAsync(Wish wish, byte[] data, CancellationToken ct)
    {
        // No nos fiamos del Content-Type del cliente ni del servidor remoto: comprobamos la firma real del archivo.
        var (detectedType, ext) = ImageSniffer.Detect(data)
            ?? throw new BadRequestException("Formato no admitido. Usa JPG, PNG o WebP.");

        using var stream = new MemoryStream(data, writable: false);
        var key = $"wishes/{wish.OwnerId:N}/{wish.Id:N}/{Guid.NewGuid():N}.{ext}";
        var url = await storage.UploadAsync(key, stream, detectedType, ct);

        var image = new WishImage
        {
            WishId = wish.Id,
            StorageKey = key,
            Url = url,
            Position = wish.Images.Count == 0 ? 0 : wish.Images.Max(i => i.Position) + 1,
        };
        db.WishImages.Add(image);
        wish.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return new WishImageDto(image.Id, image.Url);
    }

    public async Task DeleteImageAsync(Guid wishId, Guid imageId, CancellationToken ct)
    {
        var wish = await LoadOwnedAsync(wishId, ct, includeDetails: true);
        var image = wish.Images.FirstOrDefault(i => i.Id == imageId)
            ?? throw new NotFoundException("Imagen no encontrada.");

        db.WishImages.Remove(image);
        wish.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
        await storage.DeleteAsync(image.StorageKey, ct);
    }

    /// <summary>Etiquetas que ya usa el usuario, para autocompletar y filtrar.</summary>
    public async Task<IReadOnlyList<string>> GetMyTagsAsync(CancellationToken ct)
    {
        var ownerId = currentUser.RequireUserId();
        var tags = await db.Wishes.Where(w => w.OwnerId == ownerId).Select(w => w.Tags).ToListAsync(ct);
        return tags.SelectMany(t => t).Distinct().Order().ToList();
    }

    // ---------------------------------------------------------------------

    private static IQueryable<Wish> ApplyFilters(IQueryable<Wish> wishes, WishQuery q)
    {
        if (!string.IsNullOrWhiteSpace(q.Q))
        {
            var pattern = "%" + EscapeLike(q.Q.Trim().ToLowerInvariant()) + "%";
            wishes = wishes.Where(w =>
                EF.Functions.Like(w.Title.ToLower(), pattern, "\\")
                || (w.Description != null && EF.Functions.Like(w.Description.ToLower(), pattern, "\\"))
                || (w.Notes != null && EF.Functions.Like(w.Notes.ToLower(), pattern, "\\")));
        }
        if (q.MinPrice is { } min) wishes = wishes.Where(w => w.Price >= min);
        if (q.MaxPrice is { } max) wishes = wishes.Where(w => w.Price <= max);
        if (q.Priority is { } priority) wishes = wishes.Where(w => w.Priority == priority);
        if (q.Status is { } status) wishes = wishes.Where(w => w.Status == status);

        var tags = ParseTags(q.Tags);
        if (tags.Count > 0) wishes = wishes.Where(w => w.Tags.Any(t => tags.Contains(t)));

        return wishes;
    }

    private static IQueryable<Wish> ApplySort(IQueryable<Wish> wishes, string? sort, Guid? listId) => sort switch
    {
        WishSort.Oldest => wishes.OrderBy(w => w.CreatedAt).ThenBy(w => w.Id),
        // Los deseos sin precio van siempre al final.
        WishSort.PriceAsc => wishes.OrderBy(w => w.Price == null).ThenBy(w => w.Price).ThenBy(w => w.Id),
        WishSort.PriceDesc => wishes.OrderBy(w => w.Price == null).ThenByDescending(w => w.Price).ThenBy(w => w.Id),
        WishSort.Priority => wishes.OrderByDescending(w => w.Priority).ThenByDescending(w => w.CreatedAt).ThenBy(w => w.Id),
        WishSort.Title => wishes.OrderBy(w => w.Title).ThenBy(w => w.Id),
        WishSort.Manual when listId is { } id => wishes
            .OrderBy(w => w.ListItems.Where(i => i.WishListId == id).Select(i => i.Position).FirstOrDefault())
            .ThenBy(w => w.Id),
        _ => wishes.OrderByDescending(w => w.CreatedAt).ThenBy(w => w.Id),
    };

    private static IQueryable<Wish> WithDetails(IQueryable<Wish> wishes) => wishes
        .Include(w => w.Links)
        .Include(w => w.Images)
        .Include(w => w.ListItems)
        .AsSplitQuery()
        .AsNoTracking();

    private void Apply(Wish wish, WishUpsertRequest req)
    {
        wish.Title = req.Title.Trim();
        wish.Description = NullIfBlank(req.Description);
        wish.Notes = NullIfBlank(req.Notes);
        wish.Price = req.Price;
        wish.Currency = (req.Currency ?? wish.Currency).ToUpperInvariant();
        wish.Priority = req.Priority ?? wish.Priority;
        wish.Status = req.Status ?? wish.Status;
        wish.Tags = NormalizeTags(req.Tags);

        var position = 0;
        foreach (var link in req.Links ?? [])
        {
            var entity = new WishLink
            {
                WishId = wish.Id,
                Url = link.Url.Trim(),
                Store = NullIfBlank(link.Store) ?? GuessStore(link.Url),
                Price = link.Price,
                Position = position++,
            };
            wish.Links.Add(entity);
            db.WishLinks.Add(entity);
        }
    }

    /// <summary>Deja el deseo exactamente en las listas indicadas (todas deben ser tuyas).</summary>
    private async Task SyncListsAsync(Wish wish, IReadOnlyList<Guid> listIds, CancellationToken ct)
    {
        var wanted = listIds.Distinct().ToList();
        var ownedCount = await db.WishLists.CountAsync(l => wanted.Contains(l.Id) && l.OwnerId == wish.OwnerId, ct);
        if (ownedCount != wanted.Count) throw new BadRequestException("Alguna de las listas no existe.");

        var current = await db.WishListItems.Where(i => i.WishId == wish.Id).ToListAsync(ct);
        db.WishListItems.RemoveRange(current.Where(i => !wanted.Contains(i.WishListId)));

        foreach (var listId in wanted.Where(id => current.All(i => i.WishListId != id)))
        {
            var maxPosition = await db.WishListItems.Where(i => i.WishListId == listId)
                .MaxAsync(i => (int?)i.Position, ct) ?? -1;
            db.WishListItems.Add(new WishListItem { WishListId = listId, WishId = wish.Id, Position = maxPosition + 1 });
        }
    }

    private async Task<Wish> LoadOwnedAsync(Guid id, CancellationToken ct, bool includeDetails = false)
    {
        var ownerId = currentUser.RequireUserId();
        IQueryable<Wish> query = db.Wishes;
        if (includeDetails) query = query.Include(w => w.Links).Include(w => w.Images).AsSplitQuery();
        return await query.FirstOrDefaultAsync(w => w.Id == id && w.OwnerId == ownerId, ct)
            ?? throw new NotFoundException("Deseo no encontrado.");
    }

    /// <summary>Favorito y reservas del visitante para cada deseo. Solo se llama con deseos ajenos.</summary>
    private async Task<Dictionary<Guid, WishViewerDto>> ViewerStatesAsync(Guid viewerId, Guid[] wishIds, CancellationToken ct)
    {
        if (wishIds.Length == 0) return [];

        var reservations = await db.WishReservations.AsNoTracking()
            .Where(r => wishIds.Contains(r.WishId))
            .Select(r => new { r.WishId, r.UserId })
            .ToListAsync(ct);
        var favorites = (await db.WishFavorites.AsNoTracking()
            .Where(f => f.UserId == viewerId && wishIds.Contains(f.WishId))
            .Select(f => f.WishId)
            .ToListAsync(ct)).ToHashSet();

        return wishIds.ToDictionary(id => id, id =>
        {
            var reservation = reservations.FirstOrDefault(r => r.WishId == id);
            return new WishViewerDto(
                IsFavorite: favorites.Contains(id),
                IsReservedByMe: reservation is not null && reservation.UserId == viewerId,
                IsReservedByOther: reservation is not null && reservation.UserId != viewerId);
        });
    }

    internal static WishDto ToDto(Wish w, Guid viewerId, WishViewerDto? viewer) => new(
        w.Id, w.OwnerId, w.Title, w.Description, w.Notes, w.Price, w.Currency, w.Priority, w.Status,
        w.Tags,
        w.Links.OrderBy(l => l.Position).Select(l => new WishLinkDto(l.Id, l.Url, l.Store, l.Price)).ToList(),
        w.Images.OrderBy(i => i.Position).Select(i => new WishImageDto(i.Id, i.Url)).ToList(),
        w.OwnerId == viewerId ? w.ListItems.Select(i => i.WishListId).ToList() : [],
        w.CreatedAt, w.UpdatedAt, viewer);

    internal static List<string> ParseTags(string? csv) =>
        NormalizeTags(csv?.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries));

    private static List<string> NormalizeTags(IEnumerable<string>? tags) =>
        (tags ?? []).Select(t => t.Trim().ToLowerInvariant()).Where(t => t.Length > 0).Distinct().ToList();

    private static string? NullIfBlank(string? s) => string.IsNullOrWhiteSpace(s) ? null : s.Trim();

    private static string EscapeLike(string s) => s.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_");

    /// <summary>"https://www.amazon.es/..." → "amazon.es"</summary>
    internal static string? GuessStore(string url) =>
        Uri.TryCreate(url, UriKind.Absolute, out var uri)
            ? (uri.Host.StartsWith("www.", StringComparison.OrdinalIgnoreCase) ? uri.Host[4..] : uri.Host)
            : null;
}

internal static class ImageSniffer
{
    public static (string ContentType, string Extension)? Detect(ReadOnlySpan<byte> b)
    {
        if (b.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return ("image/jpeg", "jpg");
        if (b.Length >= 8 && b[..8].SequenceEqual(new byte[] { 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A })) return ("image/png", "png");
        if (b.Length >= 12 && b[..4].SequenceEqual("RIFF"u8) && b[8..12].SequenceEqual("WEBP"u8)) return ("image/webp", "webp");
        return null;
    }
}
