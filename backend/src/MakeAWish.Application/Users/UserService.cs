using MakeAWish.Application.Abstractions;
using MakeAWish.Application.Common;
using Microsoft.EntityFrameworkCore;

namespace MakeAWish.Application.Users;

public sealed class UserService(IAppDbContext db, ICurrentUser currentUser)
{
    /// <summary>Busca usuarios por @usuario o nombre visible.</summary>
    public async Task<IReadOnlyList<PublicUserDto>> SearchAsync(string? q, CancellationToken ct)
    {
        var viewerId = currentUser.RequireUserId();
        var term = q?.Trim().TrimStart('@').ToLowerInvariant();
        if (string.IsNullOrEmpty(term) || term.Length < 2) return [];
        if (term.Length > 50) term = term[..50];

        var pattern = "%" + term.Replace("\\", "\\\\").Replace("%", "\\%").Replace("_", "\\_") + "%";
        return await db.Users.AsNoTracking()
            .Where(u => u.Id != viewerId)
            .Where(u => EF.Functions.Like(u.Username, pattern, "\\") || EF.Functions.Like(u.DisplayName.ToLower(), pattern, "\\"))
            .OrderBy(u => u.Username.StartsWith(term) ? 0 : 1)
            .ThenBy(u => u.Username)
            .Take(20)
            .Select(u => new PublicUserDto(u.Id, u.Username, u.DisplayName, u.AvatarUrl))
            .ToListAsync(ct);
    }

    public async Task<PublicUserDto> GetByUsernameAsync(string username, CancellationToken ct)
    {
        currentUser.RequireUserId();
        var name = username.Trim().TrimStart('@').ToLowerInvariant();
        return await db.Users.AsNoTracking()
            .Where(u => u.Username == name)
            .Select(u => new PublicUserDto(u.Id, u.Username, u.DisplayName, u.AvatarUrl))
            .FirstOrDefaultAsync(ct)
            ?? throw new NotFoundException("Usuario no encontrado.");
    }
}
