using FluentValidation;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Application.Lists;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Circles;

public sealed class CircleService(
    IAppDbContext db,
    ICurrentUser currentUser,
    TimeProvider clock,
    IValidator<CircleUpsertRequest> upsertValidator,
    IValidator<SetCircleMembersRequest> membersValidator)
{
    public const int MaxCirclesPerUser = 30;

    public async Task<IReadOnlyList<CircleDto>> GetMineAsync(CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var rows = await db.Circles.AsNoTracking()
            .Where(c => c.OwnerId == me)
            .OrderBy(c => c.Name)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.CreatedAt,
                Members = c.Members.Select(m => new PublicUserDto(m.Member!.Id, m.Member.Username, m.Member.DisplayName, m.Member.AvatarUrl)).ToList(),
            })
            .ToListAsync(ct);

        return rows.Select(r => new CircleDto(r.Id, r.Name, r.Members.OrderBy(m => m.Username).ToList(), r.CreatedAt)).ToList();
    }

    public async Task<CircleDto> CreateAsync(CircleUpsertRequest req, CancellationToken ct)
    {
        await upsertValidator.ValidateAndThrowAsync(req, ct);
        var me = currentUser.RequireUserId();

        var count = await db.Circles.CountAsync(c => c.OwnerId == me, ct);
        if (count >= MaxCirclesPerUser) throw new BadRequestException($"Máximo {MaxCirclesPerUser} círculos.");

        var circle = new Circle { OwnerId = me, Name = req.Name.Trim(), CreatedAt = clock.GetUtcNow() };
        db.Circles.Add(circle);
        await db.SaveChangesAsync(ct);
        return await GetAsync(circle.Id, ct);
    }

    public async Task<CircleDto> UpdateAsync(Guid id, CircleUpsertRequest req, CancellationToken ct)
    {
        await upsertValidator.ValidateAndThrowAsync(req, ct);
        var circle = await LoadOwnedAsync(id, ct, includeMembers: false);
        circle.Name = req.Name.Trim();
        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    /// <summary>Borra el círculo. Las listas que lo usaban dejan de aplicarlo.</summary>
    public async Task DeleteAsync(Guid id, CancellationToken ct)
    {
        var circle = await LoadOwnedAsync(id, ct, includeMembers: false);
        db.Circles.Remove(circle);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Deja el círculo con exactamente estas personas. Solo se admiten amigos aceptados.</summary>
    public async Task<CircleDto> SetMembersAsync(Guid id, SetCircleMembersRequest req, CancellationToken ct)
    {
        await membersValidator.ValidateAndThrowAsync(req, ct);
        var me = currentUser.RequireUserId();
        var circle = await LoadOwnedAsync(id, ct, includeMembers: true);

        var wanted = req.UserIds.Distinct().ToList();
        var friendIds = await FriendLookup.AcceptedFriendIdsAsync(db, me, ct);
        if (wanted.Any(uid => !friendIds.Contains(uid)))
            throw new BadRequestException("Solo puedes añadir a tus amigos a un círculo.");

        db.CircleMembers.RemoveRange(circle.Members.Where(m => !wanted.Contains(m.UserId)));
        foreach (var userId in wanted.Where(uid => circle.Members.All(m => m.UserId != uid)))
            circle.Members.Add(new CircleMember { CircleId = circle.Id, UserId = userId });

        await db.SaveChangesAsync(ct);
        return await GetAsync(id, ct);
    }

    // ---------------------------------------------------------------------

    private async Task<CircleDto> GetAsync(Guid id, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var row = await db.Circles.AsNoTracking()
            .Where(c => c.Id == id && c.OwnerId == me)
            .Select(c => new
            {
                c.Id,
                c.Name,
                c.CreatedAt,
                Members = c.Members.Select(m => new PublicUserDto(m.Member!.Id, m.Member.Username, m.Member.DisplayName, m.Member.AvatarUrl)).ToList(),
            })
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Círculo no encontrado.");

        return new CircleDto(row.Id, row.Name, row.Members.OrderBy(m => m.Username).ToList(), row.CreatedAt);
    }

    private async Task<Circle> LoadOwnedAsync(Guid id, CancellationToken ct, bool includeMembers)
    {
        var me = currentUser.RequireUserId();
        IQueryable<Circle> query = db.Circles;
        if (includeMembers) query = query.Include(c => c.Members);
        return await query.FirstOrDefaultAsync(c => c.Id == id && c.OwnerId == me, ct)
            ?? throw new NotFoundException("Círculo no encontrado.");
    }
}
