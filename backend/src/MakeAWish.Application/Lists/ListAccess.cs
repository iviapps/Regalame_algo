using System.Linq.Expressions;
using MakeAWish.Application.Abstractions;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Lists;

/// <summary>
/// Punto único donde se decide quién ve qué lista. Todas las consultas pasan por aquí.
/// La regla es la de <c>VisibilityPolicy</c>, escrita como expresión traducible a SQL:
/// dueño → siempre; DENY (persona o círculo) → nunca; Pública → todos; Amigos → amigos
/// aceptados; Personalizada → solo ALLOW explícitos.
/// </summary>
public static class ListAccess
{
    /// <param name="viewerId">Usuario que consulta.</param>
    /// <param name="friendIds">Amigos aceptados del visitante (ver <see cref="FriendLookup"/>).</param>
    // Ojo: EF Core no traduce llamadas a métodos propios dentro de la expresión, por eso
    // la condición "la regla es para el visitante" va escrita en línea (usuario o miembro de círculo).
    public static Expression<Func<WishList, bool>> VisibleTo(Guid viewerId, Guid[] friendIds) =>
        l => l.OwnerId == viewerId
            || (
                !l.AccessRules.Any(r => r.Effect == AccessEffect.Deny
                    && (r.SubjectUserId == viewerId || r.SubjectCircle!.Members.Any(m => m.UserId == viewerId)))
                && (
                    l.Visibility == ListVisibility.Public
                    || (l.Visibility == ListVisibility.Friends && friendIds.Contains(l.OwnerId))
                    || (l.Visibility == ListVisibility.Custom
                        && l.AccessRules.Any(r => r.Effect == AccessEffect.Allow
                            && (r.SubjectUserId == viewerId || r.SubjectCircle!.Members.Any(m => m.UserId == viewerId))))
                ));
}

/// <summary>Consultas de amistad reutilizables.</summary>
public static class FriendLookup
{
    public static Task<Guid[]> AcceptedFriendIdsAsync(IAppDbContext db, Guid userId, CancellationToken ct) =>
        db.Friendships.AsNoTracking()
            .Where(f => f.Status == FriendshipStatus.Accepted && (f.RequesterId == userId || f.AddresseeId == userId))
            .Select(f => f.RequesterId == userId ? f.AddresseeId : f.RequesterId)
            .ToArrayAsync(ct);
}
