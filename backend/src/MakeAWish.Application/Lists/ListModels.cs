using FluentValidation;
using MakeAWish.Application.Common;
using MakeAWish.Domain.Entities;

namespace MakeAWish.Application.Lists;

public sealed record WishListDto(
    Guid Id,
    PublicUserDto Owner,
    bool IsOwner,
    string Title,
    string? Description,
    string? Occasion,
    DateOnly? EventDate,
    string? CoverImageUrl,
    ListVisibility Visibility,
    int WishCount,
    /// <summary>Hasta 4 imágenes de los deseos, para la portada en mosaico.</summary>
    IReadOnlyList<string> PreviewImages,
    DateTimeOffset CreatedAt,
    DateTimeOffset UpdatedAt);

public sealed record WishListUpsertRequest(
    string Title,
    string? Description,
    string? Occasion,
    DateOnly? EventDate,
    string? CoverImageUrl,
    ListVisibility Visibility);

public sealed record AddWishToListRequest(Guid WishId);

public sealed record ReorderListRequest(IReadOnlyList<Guid> WishIds);

public sealed class WishListUpsertValidator : AbstractValidator<WishListUpsertRequest>
{
    public WishListUpsertValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MaximumLength(80);
        RuleFor(x => x.Description).MaximumLength(500);
        RuleFor(x => x.Occasion).MaximumLength(40);
        RuleFor(x => x.CoverImageUrl).MaximumLength(2048)
            .Must(u => Uri.TryCreate(u, UriKind.Absolute, out var uri) && uri.Scheme is "http" or "https")
            .When(x => !string.IsNullOrWhiteSpace(x.CoverImageUrl))
            .WithMessage("La portada debe ser una URL http(s).");
        RuleFor(x => x.Visibility).IsInEnum();
    }
}
