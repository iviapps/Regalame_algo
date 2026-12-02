using FluentValidation;
using MakeAWish.Application.Common;
using MakeAWish.Domain.Entities;

namespace MakeAWish.Application.Lists;

public enum AccessSubjectType { User = 0, Circle = 1 }

/// <summary>Regla de una lista. Trae la persona o el círculo, según el caso (el otro es null).</summary>
public sealed record AccessRuleDto(
    Guid Id,
    AccessEffect Effect,
    PublicUserDto? User,
    CircleSummaryDto? Circle);

public sealed record CircleSummaryDto(Guid Id, string Name);

public sealed record ListAccessDto(ListVisibility Visibility, IReadOnlyList<AccessRuleDto> Rules);

public sealed record AccessRuleInput(AccessSubjectType SubjectType, Guid SubjectId, AccessEffect Effect);

/// <summary>Sustituye todas las reglas de la lista por estas.</summary>
public sealed record SetListAccessRequest(IReadOnlyList<AccessRuleInput> Rules);

public sealed class SetListAccessValidator : AbstractValidator<SetListAccessRequest>
{
    public SetListAccessValidator()
    {
        RuleFor(x => x.Rules).NotNull().Must(r => r.Count <= 300).WithMessage("Como mucho 300 reglas por lista.");
        RuleForEach(x => x.Rules).ChildRules(r =>
        {
            r.RuleFor(x => x.SubjectId).NotEmpty();
            r.RuleFor(x => x.SubjectType).IsInEnum();
            r.RuleFor(x => x.Effect).IsInEnum();
        });
    }
}
