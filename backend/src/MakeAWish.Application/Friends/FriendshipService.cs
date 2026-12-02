using FluentValidation;
using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using MakeAWish.Application.Lists;
using MakeAWish.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Friends;

public sealed class FriendshipService(
    IAppDbContext db,
    ICurrentUser currentUser,
    TimeProvider clock,
    IValidator<SendFriendRequest> validator)
{
    public async Task<IReadOnlyList<FriendDto>> GetFriendsAsync(CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var rows = await db.Friendships.AsNoTracking()
            .Where(f => f.Status == FriendshipStatus.Accepted && (f.RequesterId == me || f.AddresseeId == me))
            .Select(f => new
            {
                f.RequesterId,
                f.RespondedAt,
                f.CreatedAt,
                Requester = new PublicUserDto(f.Requester!.Id, f.Requester.Username, f.Requester.DisplayName, f.Requester.AvatarUrl),
                Addressee = new PublicUserDto(f.Addressee!.Id, f.Addressee.Username, f.Addressee.DisplayName, f.Addressee.AvatarUrl),
            })
            .ToListAsync(ct);

        return rows
            .Select(r => new FriendDto(r.RequesterId == me ? r.Addressee : r.Requester, r.RespondedAt ?? r.CreatedAt))
            .OrderBy(f => f.User.Username)
            .ToList();
    }

    public async Task<FriendRequestsDto> GetRequestsAsync(CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var rows = await db.Friendships.AsNoTracking()
            .Where(f => f.Status == FriendshipStatus.Pending && (f.RequesterId == me || f.AddresseeId == me))
            .OrderByDescending(f => f.CreatedAt)
            .Select(f => new
            {
                f.Id,
                f.RequesterId,
                f.CreatedAt,
                Requester = new PublicUserDto(f.Requester!.Id, f.Requester.Username, f.Requester.DisplayName, f.Requester.AvatarUrl),
                Addressee = new PublicUserDto(f.Addressee!.Id, f.Addressee.Username, f.Addressee.DisplayName, f.Addressee.AvatarUrl),
            })
            .ToListAsync(ct);

        var incoming = rows.Where(r => r.RequesterId != me)
            .Select(r => new FriendRequestDto(r.Id, r.Requester, Incoming: true, r.CreatedAt)).ToList();
        var outgoing = rows.Where(r => r.RequesterId == me)
            .Select(r => new FriendRequestDto(r.Id, r.Addressee, Incoming: false, r.CreatedAt)).ToList();
        return new FriendRequestsDto(incoming, outgoing);
    }

    public async Task<FriendRequestDto> SendRequestAsync(SendFriendRequest req, CancellationToken ct)
    {
        await validator.ValidateAndThrowAsync(req, ct);
        var me = currentUser.RequireUserId();
        var name = req.Username.Trim().TrimStart('@').ToLowerInvariant();

        var target = await db.Users.AsNoTracking()
            .Where(u => u.Username == name)
            .Select(u => new PublicUserDto(u.Id, u.Username, u.DisplayName, u.AvatarUrl))
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Usuario no encontrado.");

        if (target.Id == me) throw new BadRequestException("No puedes enviarte una solicitud a ti mismo.");

        var existing = await db.Friendships.AsNoTracking()
            .FirstOrDefaultAsync(f => (f.RequesterId == me && f.AddresseeId == target.Id)
                                      || (f.RequesterId == target.Id && f.AddresseeId == me), ct);
        if (existing is not null)
        {
            if (existing.Status == FriendshipStatus.Accepted) throw new ConflictException("Ya sois amigos.");
            if (existing.RequesterId == me) throw new ConflictException("Ya enviaste una solicitud a esta persona.");
            throw new ConflictException("Esta persona ya te ha enviado una solicitud. Acéptala en tus solicitudes.");
        }

        var friendship = new Friendship
        {
            RequesterId = me,
            AddresseeId = target.Id,
            Status = FriendshipStatus.Pending,
            CreatedAt = clock.GetUtcNow(),
        };
        db.Friendships.Add(friendship);
        await db.SaveChangesAsync(ct);
        return new FriendRequestDto(friendship.Id, target, Incoming: false, friendship.CreatedAt);
    }

    /// <summary>Acepta una solicitud que te han enviado.</summary>
    public async Task AcceptRequestAsync(Guid requestId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var friendship = await db.Friendships.FirstOrDefaultAsync(
                f => f.Id == requestId && f.AddresseeId == me && f.Status == FriendshipStatus.Pending, ct)
            ?? throw new NotFoundException("Solicitud no encontrada.");

        friendship.Status = FriendshipStatus.Accepted;
        friendship.RespondedAt = clock.GetUtcNow();
        await db.SaveChangesAsync(ct);
    }

    /// <summary>Rechaza una solicitud recibida o cancela una enviada.</summary>
    public async Task DeleteRequestAsync(Guid requestId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var friendship = await db.Friendships.FirstOrDefaultAsync(
                f => f.Id == requestId && f.Status == FriendshipStatus.Pending
                     && (f.RequesterId == me || f.AddresseeId == me), ct)
            ?? throw new NotFoundException("Solicitud no encontrada.");

        db.Friendships.Remove(friendship);
        await db.SaveChangesAsync(ct);
    }

    /// <summary>
    /// Deja de ser amigo. Además, la persona sale de tus círculos y de los tuyos.
    /// Las reglas de lista explícitas (permitir/bloquear) se conservan.
    /// </summary>
    public async Task RemoveFriendAsync(Guid userId, CancellationToken ct)
    {
        var me = currentUser.RequireUserId();
        var friendship = await db.Friendships.FirstOrDefaultAsync(
                f => f.Status == FriendshipStatus.Accepted
                     && ((f.RequesterId == me && f.AddresseeId == userId) || (f.RequesterId == userId && f.AddresseeId == me)), ct)
            ?? throw new NotFoundException("Esa persona no está en tus amigos.");

        var circleMemberships = await db.CircleMembers
            .Where(m => (m.UserId == userId && m.Circle!.OwnerId == me)
                        || (m.UserId == me && m.Circle!.OwnerId == userId))
            .ToListAsync(ct);

        db.CircleMembers.RemoveRange(circleMemberships);
        db.Friendships.Remove(friendship);
        await db.SaveChangesAsync(ct);
    }
}
