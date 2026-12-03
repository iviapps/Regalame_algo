using FluentValidation;

namespace MakeAWish.Application.Auth;

public sealed record RegisterRequest(string Email, string Username, string DisplayName, string Password, string? InviteCode = null);

/// <summary>Quién puede crear cuenta. Sin código configurado y sin Open, el registro queda cerrado.</summary>
public sealed class RegistrationOptions
{
    public const string Section = "Registration";
    /// <summary>Código que hay que escribir para registrarse (variable Registration__InviteCode).</summary>
    public string? InviteCode { get; init; }
    /// <summary>Registro libre, sin código. Solo para desarrollo local.</summary>
    public bool Open { get; init; }
}
public sealed record LoginRequest(string Login, string Password);
public sealed record RefreshRequest(string RefreshToken);

public sealed record UserDto(Guid Id, string Username, string DisplayName, string Email, string? AvatarUrl, bool OnboardingCompleted, bool TourCompleted);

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
