using System.Linq.Expressions;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Lists;
using MakeAWish.Domain.Entities;

namespace MakeAWish.Application.Wishes;

public static class WishAccess
{
    /// <summary>
    /// Un deseo es visible si es tuyo, o si está en una lista que puedes ver y no está archivado.
    /// Misma regla que usan la búsqueda y el detalle de deseos.
    /// </summary>
    public static Expression<Func<Wish, bool>> Visible(IAppDbContext db, Guid viewerId, Guid[] friendIds)
    {
        var visibleLists = db.WishLists.Where(ListAccess.VisibleTo(viewerId, friendIds));
        return w => w.OwnerId == viewerId
                    || (w.Status != WishStatus.Archived && visibleLists.Any(l => l.Items.Any(i => i.WishId == w.Id)));
    }
}
