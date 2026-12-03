using FluentValidation;

namespace MakeAWish.Application.Auth;

public sealed record RegisterRequest(string Email, string Username, string DisplayName, string Password, string? InviteCode = null);

/// <summary>
/// Quién puede crear cuenta: con una invitación personal, o con el código maestro (que además da permiso para invitar).
/// Sin código maestro y sin Open, solo se entra por invitación.
/// </summary>
public sealed class RegistrationOptions
{
    public const string Section = "Registration";
    /// <summary>Código maestro (variable Registration__InviteCode). Se puede quitar cuando ya tengas tu cuenta.</summary>
    public string? InviteCode { get; init; }
    /// <summary>Registro libre, sin código. Solo para desarrollo local.</summary>
    public bool Open { get; init; }
}
public sealed record LoginRequest(string Login, string Password);
public sealed record RefreshRequest(string RefreshToken);

public sealed record UserDto(Guid Id, string Username, string DisplayName, string Email, string? AvatarUrl, bool OnboardingCompleted, bool TourCompleted, bool CanInvite);

public sealed record AuthResponse(string AccessToken, DateTimeOffset AccessTokenExpiresAt, string RefreshToken, UserDto User);

public sealed record UpdateProfileRequest(string? DisplayName, bool? OnboardingCompleted, bool? TourCompleted);

public sealed class RegisterValidator : AbstractValidator<RegisterRequest>
{
    public RegisterValidator()
    {
        RuleFor(x => x.Email).NotEmpty().EmailAddress().MaximumLength(254);
        RuleFor(x => x.Username).NotEmpty()
            .Matches("^[a-zA-Z0-9_.]{3,30}$")
            .WithMessage("El usuario debe tener 3-30 caracteres: letras, números, guion bajo o punto.");
        RuleFor(x => x.DisplayName).NotEmpty().MaximumLength(60);
        RuleFor(x => x.Password).NotEmpty().MinimumLength(8).MaximumLength(128);
        RuleFor(x => x.InviteCode).MaximumLength(200);
    }
}

public sealed class LoginValidator : AbstractValidator<LoginRequest>
{
    public LoginValidator()
    {
        RuleFor(x => x.Login).NotEmpty().MaximumLength(254);
        RuleFor(x => x.Password).NotEmpty().MaximumLength(128);
    }
}

public sealed class UpdateProfileValidator : AbstractValidator<UpdateProfileRequest>
{
    public UpdateProfileValidator()
    {
        RuleFor(x => x.DisplayName).NotEmpty().MaximumLength(60).When(x => x.DisplayName is not null);
    }
}
