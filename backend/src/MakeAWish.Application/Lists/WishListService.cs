using FluentValidation;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Lists;

public sealed class WishListService(
    IAppDbContext db,
    ICurrentUser currentUser,
    TimeProvider clock,
    IValidator<WishListUpsertRequest> validator)
{
    public async Task<IReadOnlyList<WishListDto>> GetMineAsync(CancellationToken ct)
    {
        var viewerId = currentUser.RequireUserId();
        return await ProjectAsync(db.WishLists.Where(l => l.OwnerId == viewerId), viewerId, ct);
    }

    /// <summary>Listas de otro usuario que el visitante puede ver.</summary>
    public async Task<IReadOnlyList<WishListDto>> GetByUserAsync(Guid ownerId, CancellationToken ct)
    {
        var viewerId = currentUser.RequireUserId();
        var friendIds = await FriendLookup.AcceptedFriendIdsAsync(db, viewerId, ct);
        var lists = db.WishLists.Where(l => l.OwnerId == ownerId).Where(ListAccess.VisibleTo(viewerId, friendIds));
        return await ProjectAsync(lists, viewerId, ct);
    }

    public async Task<WishListDto> GetAsync(Guid id, CancellationToken ct)
    {
        var viewerId = currentUser.RequireUserId();
        var friendIds = await FriendLookup.AcceptedFriendIdsAsync(db, viewerId, ct);
        var result = await ProjectAsync(db.WishLists.Where(l => l.Id == id).Where(ListAccess.VisibleTo(viewerId, friendIds)), viewerId, ct);
        return result.FirstOrDefault() ?? throw new NotFoundException("Lista no encontrada.");
    }

    public async Task<WishListDto> CreateAsync(WishListUpsertRequest req, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(req, ct);
        var list = new WishList { OwnerId = currentUser.RequireUserId() };
        Apply(list, req);
        db.WishLists.Add(list);
        await db.SaveChangesAsync(ct);
        return await GetAsync(list.Id, ct);
    }

    public async Task<WishListDto> UpdateAsync(Guid id, WishListUpsertRequest req, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(req, ct);
        var list = await LoadOwnedAsync(id, ct);
        Apply(list, req);
        list.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return await GetAsync(list.Id, ct);
    }

    /// <summary>Borra la lista; los deseos siguen existiendo (pueden estar en otras listas).</summary>
    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var list = await LoadOwnedAsync(id, ct);
        db.WishLists.Remove(list);
        await db.SaveChangesAsync(ct);
    }

    public async Task AddWishAsync(Guid listId, AddWishToListRequest req, CancellationToken ct)
    {
        var list = await LoadOwnedAsync(listId, ct);
        var ownsWish = await db.Wishes.AnyAsync(w => w.Id == req.WishId && w.OwnerId == list.OwnerId, ct);
        if (!ownsWish) throw new NotFoundException("Deseo no encontrado.");

        if (await db.WishListItems.AnyAsync(i => i.WishListId == listId && i.WishId == req.WishId, ct)) return;

        var maxPosition = await db.WishListItems.Where(i => i.WishListId == listId).MaxAsync(i => (int?)i.Position, ct) ?? -1;
        db.WishListItems.Add(new WishListItem { WishListId = listId, WishId = req.WishId, Position = maxPosition + 1 });
        list.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
    }

    public async Task RemoveWishAsync(Guid listId, Guid wishId, CancellationToken ct)
    {
        var list = await LoadOwnedAsync(listId, ct);
        var item = await db.WishListItems.FirstOrDefaultAsync(i => i.WishListId == listId && i.WishId == wishId, ct);
        if (item is null) return;
        db.WishListItems.Remove(item);
        list.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Orden manual: los deseos enviados se colocan en ese orden, el resto detrás.</summary>
    public async Task ReorderAsync(Guid listId, ReorderListRequest req, CancellationToken ct)
    {
        var list = await LoadOwnedAsync(listId, ct);
        var items = await db.WishListItems.Where(i => i.WishListId == listId).ToListAsync(ct);

        var position = 0;
        foreach (var wishId in req.WishIds.Distinct())
        {
            var item = items.FirstOrDefault(i => i.WishId == wishId);
            if (item is not null) item.Position = position++;
        }
        foreach (var item in items.Where(i => !req.WishIds.Contains(i.WishId)).OrderBy(i => i.Position))
            item.Position = position++;

        list.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
    }

    // ---------------------------------------------------------------------

    private async Task<IReadOnlyList<WishListDto>> ProjectAsync(IQueryable<WishList> lists, Guid viewerId, CancellationToken ct)
    {
        var rows = await lists
            .OrderByDescending(l => l.UpdatedAt)
            .Select(l => new
            {
                List = l,
                Owner = new PublicUserDto(l.Owner!.Id, l.Owner.Username, l.Owner.DisplayName, l.Owner.AvatarUrl),
                // El dueño ve también los archivados; los demás no.
                Count = l.Items.Count(i => l.OwnerId == viewerId || i.Wish!.Status != WishStatus.Archived),
                Preview = l.Items
                    .Where(i => l.OwnerId == viewerId || i.Wish!.Status != WishStatus.Archived)
                    .OrderBy(i => i.Position)
                    .SelectMany(i => i.Wish!.Images.OrderBy(img => img.Position).Take(1).Select(img => img.Url))
                    .Take(4)
                    .ToList(),
            })
            .AsNoTracking()
            .ToListAsync(ct);

        return rows.Select(r => new WishListDto(
            r.List.Id, r.Owner, r.List.OwnerId == viewerId, r.List.Title, r.List.Description, r.List.Occasion,
            r.List.EventDate, r.List.CoverImageUrl, r.List.Visibility, r.Count, r.Preview,
            r.List.CreatedAt, r.List.UpdatedAt)).ToList();
    }

    private static void Apply(WishList list, WishListUpsertRequest req)
    {
        list.Title = req.Title.Trim();
        list.Description = string.IsNullOrWhiteSpace(req.Description) ? null : req.Description.Trim();
        list.Occasion = string.IsNullOrWhiteSpace(req.Occasion) ? null : req.Occasion.Trim();
        list.EventDate = req.EventDate;
        list.CoverImageUrl = string.IsNullOrWhiteSpace(req.CoverImageUrl) ? null : req.CoverImageUrl.Trim();
        list.Visibility = req.Visibility;
    }

    private async Task<WishList> LoadOwnedAsync(Guid id, CancellationToken ct)
    {
        var ownerId = currentUser.RequireUserId();
        return await db.WishLists.FirstOrDefaultAsync(l => l.Id == id && l.OwnerId == ownerId, ct)
            ?? throw new NotFoundException("Lista no encontrada.");
    }
}
