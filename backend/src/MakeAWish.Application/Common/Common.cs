using MakeAWish.Application.Abstractions;

namespace MakeAWish.Application.Common;

public abstract class AppException(string message, int statusCode) : Exception(message)
{
    public int StatusCode { get; } = statusCode;
}

public sealed class NotFoundException(string message = "No encontrado.") : AppException(message, 404);
public sealed class ForbiddenException(string message = "No tienes permiso.") : AppException(message, 403);
public sealed class ConflictException(string message) : AppException(message, 409);
public sealed class UnauthorizedException(string message = "No autenticado.") : AppException(message, 401);
public sealed class BadRequestException(string message) : AppException(message, 400);

public sealed record PagedResult<T>(IReadOnlyList<T> Items, int Page, int PageSize, int Total)
{
    public bool HasMore => Page * PageSize < Total;
}

public sealed record PublicUserDto(Guid Id, string Username, string DisplayName, string? AvatarUrl);

public static class CurrentUserExtensions
{
    public static Guid RequireUserId(this ICurrentUser user) =>
        user.UserId ?? throw new UnauthorizedException();
}
