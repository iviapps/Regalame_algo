using FluentValidation;
using MakeAWish.Application.Common;

namespace MakeAWish.Application.Friends;

public sealed record FriendDto(PublicUserDto User, DateTimeOffset Since);

/// <summary>Solicitud pendiente. Incoming = te la ha enviado el otro; si no, la enviaste tú.</summary>
public sealed record FriendRequestDto(Guid Id, PublicUserDto User, bool Incoming, DateTimeOffset CreatedAt);

public sealed record FriendRequestsDto(IReadOnlyList<FriendRequestDto> Incoming, IReadOnlyList<FriendRequestDto> Outgoing);

public sealed record SendFriendRequest(string Username);

public sealed class SendFriendRequestValidator : AbstractValidator<SendFriendRequest>
{
    public SendFriendRequestValidator()
    {
        RuleFor(x => x.Username).NotEmpty().MaximumLength(31);
    }
}
