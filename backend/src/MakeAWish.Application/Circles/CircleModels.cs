using FluentValidation;
using MakeAWish.Application.Common;

namespace MakeAWish.Application.Circles;

public sealed record CircleDto(Guid Id, string Name, IReadOnlyList<PublicUserDto> Members, DateTimeOffset CreatedAt);

public sealed record CircleUpsertRequest(string Name);

public sealed record SetCircleMembersRequest(IReadOnlyList<Guid> UserIds);

public sealed class CircleUpsertValidator : AbstractValidator<CircleUpsertRequest>
{
    public CircleUpsertValidator()
    {
        RuleFor(x => x.Name).NotEmpty().MaximumLength(40);
    }
}

public sealed class SetCircleMembersValidator : AbstractValidator<SetCircleMembersRequest>
{
    public SetCircleMembersValidator()
    {
        RuleFor(x => x.UserIds).NotNull().Must(ids => ids.Count <= 200).WithMessage("Como mucho 200 personas por círculo.");
    }
}
