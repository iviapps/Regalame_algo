using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Application.Lists;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Wishes;

/// <summary>Reservas ocultas ("Lo regalo yo") y favoritos sobre deseos ajenos.</summary>
public sealed class GiftService(IAppDbContext db, ICurrentUser currentUser, TimeProvider clock)
{
    private const string AlreadyReserved = "Otra persona ya lo regala.";

    /// <summary>
    /// Reserva el deseo para el visitante. Es idempotente: si ya lo reservaste, no pasa nada.
    /// El dueño no puede reservar sus propios deseos y nadie más ve que lo reservaste tú.
    /// </summary>
    public async Task ReserveAsync(Guid wishId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var wish = await VisibleWishAsync(wishId, me, ct);

        if (wish.OwnerId == me) throw new BadRequestException("No puedes reservar tu propio deseo.");
        if (wish.Status != WishStatus.Wished) throw new ConflictException("Este deseo ya no está disponible.");

        var current = await db.WishReservations.AsNoTracking().FirstOrDefaultAsync(r => r.WishId == wishId, ct);
        if (current is not null)
        {
            if (current.UserId == me) return;
            throw new ConflictException(AlreadyReserved);
        }

        db.WishReservations.Add(new WishReservation { WishId = wishId, UserId = me, CreatedAt = clock.GetUtcNow() });
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Dos peticiones a la vez: la clave primaria deja pasar solo una.
            throw new ConflictException(AlreadyReserved);
        }
    }

    /// <summary>Quita tu reserva. Solo puedes quitar la tuya.</summary>
    public async Task UnreserveAsync(Guid wishId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var reservation = await db.WishReservations.FirstOrDefaultAsync(r => r.WishId == wishId && r.UserId == me, ct);
        if (reservation is null) return;

        db.WishReservations.Remove(reservation);
        await db.SaveChangesAsync(ct);
    }

    public async Task AddFavoriteAsync(Guid wishId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var wish = await VisibleWishAsync(wishId, me, ct);
        if (wish.OwnerId == me) throw new BadRequestException("No puedes guardar en favoritos tus propios deseos.");

        if (await db.WishFavorites.AnyAsync(f => f.UserId == me && f.WishId == wishId, ct)) return;

        db.WishFavorites.Add(new WishFavorite { UserId = me, WishId = wishId, CreatedAt = clock.GetUtcNow() });
        try
        {
            await db.SaveChangesAsync(ct);
        }
        catch (DbUpdateException)
        {
            // Ya estaba guardado por otra petición simultánea: el resultado es el mismo.
        }
    }

    public async Task RemoveFavoriteAsync(Guid wishId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var favorite = await db.WishFavorites.FirstOrDefaultAsync(f => f.UserId == me && f.WishId == wishId, ct);
        if (favorite is null) return;

        db.WishFavorites.Remove(favorite);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>404 si no existe o no puedes verlo: no revelamos que existe.</summary>
    private async Task<(Guid OwnerId, WishStatus Status)> VisibleWishAsync(Guid wishId, Guid viewerId, CancellationToken ct)
    {
        var friendIds = await FriendLookup.AcceptedFriendIdsAsync(db, viewerId, ct);
        var wish = await db.Wishes.AsNoTracking()
            .Where(w => w.Id == wishId)
            .Where(WishAccess.Visible(db, viewerId, friendIds))
            .Select(w => new { w.OwnerId, w.Status })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Deseo no encontrado.");
        return (wish.OwnerId, wish.Status);
    }
}
