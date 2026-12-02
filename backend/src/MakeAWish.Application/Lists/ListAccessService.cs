using FluentValidation;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Lists;

/// <summary>Gestiona quién puede ver una lista (solo el dueño).</summary>
public sealed class ListAccessService(
    IAppDbContext db,
    ICurrentUser currentUser,
    TimeProvider clock,
    IValidator<SetListAccessRequest> validator)
{
    public async Task<ListAccessDto> GetAsync(Guid listId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var visibility = await db.WishLists.AsNoTracking()
            .Where(l => l.Id == listId && l.OwnerId == me)
            .Select(l => (ListVisibility?)l.Visibility)
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Lista no encontrada.");

        var rows = await db.ListAccessRules.AsNoTracking()
            .Where(r => r.WishListId == listId)
            .Select(r => new
            {
                r.Id,
                r.Effect,
                r.SubjectUserId,
                Username = r.SubjectUser!.Username,
                DisplayName = r.SubjectUser.DisplayName,
                AvatarUrl = r.SubjectUser.AvatarUrl,
                r.SubjectCircleId,
                CircleName = r.SubjectCircle!.Name,
            })
            .ToListAsync(ct);

        var rules = rows.Select(r => new AccessRuleDto(
            r.Id,
            r.Effect,
            r.SubjectUserId is { } uid ? new PublicUserDto(uid, r.Username!, r.DisplayName!, r.AvatarUrl) : null,
            r.SubjectCircleId is { } cid ? new CircleSummaryDto(cid, r.CircleName!) : null))
            .OrderBy(r => r.User?.Username ?? r.Circle?.Name)
            .ToList();

        return new ListAccessDto(visibility, rules);
    }

    public async Task<ListAccessDto> SetAsync(Guid listId, SetListAccessRequest req, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(req, ct);
        var me = currentUser.RequireUserId();

        var list = await db.WishLists.FirstOrDefaultAsync(l => l.Id == listId && l.OwnerId == me, ct)
            ?? throw new NotFoundException("Lista no encontrada.");

        if (req.Rules.GroupBy(r => (r.SubjectType, r.SubjectId)).Any(g => g.Count() > 1))
            throw new BadRequestException("Una persona o círculo solo puede tener una regla por lista.");

        var userIds = req.Rules.Where(r => r.SubjectType == AccessSubjectType.User).Select(r => r.SubjectId).Distinct().ToList();
        var circleIds = req.Rules.Where(r => r.SubjectType == AccessSubjectType.Circle).Select(r => r.SubjectId).Distinct().ToList();

        if (userIds.Contains(me)) throw new BadRequestException("No puedes poner una regla sobre ti mismo.");

        if (userIds.Count > 0)
        {
            var existingUsers = await db.Users.CountAsync(u => userIds.Contains(u.Id), ct);
            if (existingUsers != userIds.Count) throw new BadRequestException("Alguna de las personas no existe.");
        }

        if (circleIds.Count > 0)
        {
            var ownedCircles = await db.Circles.CountAsync(c => c.OwnerId == me && circleIds.Contains(c.Id), ct);
            if (ownedCircles != circleIds.Count) throw new BadRequestException("Alguno de los círculos no existe.");
        }

        var current = await db.ListAccessRules.Where(r => r.WishListId == listId).ToListAsync(ct);
        db.ListAccessRules.RemoveRange(current);

        foreach (var rule in req.Rules)
        {
            db.ListAccessRules.Add(new ListAccessRule
            {
                WishListId = listId,
                Effect = rule.Effect,
                SubjectUserId = rule.SubjectType == AccessSubjectType.User ? rule.SubjectId : null,
                SubjectCircleId = rule.SubjectType == AccessSubjectType.Circle ? rule.SubjectId : null,
            });
        }

        list.UpdatedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
        return await GetAsync(listId, ct);
    }
}
