using FluentValidation;
using MakeAWish.Application.Auth;
using MakeAWish.Application.Circles;
using MakeAWish.Application.Friends;
using MakeAWish.Application.Lists;
using MakeAWish.Application.Users;
using MakeAWish.Application.Wishes;

using Microsoft.Extensions.DependencyInjection;

namespace MakeAWish.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services)
    {
        ValidatorOptions.Global.LanguageManager.Culture = new System.Globalization.CultureInfo("es");
        // Nombres de campo en camelCase, igual que en el JSON ("title", no "Title").
        ValidatorOptions.Global.DisplayNameResolver = (_, member, _) =>
            member is null ? null : char.ToLowerInvariant(member.Name[0]) + member.Name[1..];
        services.AddValidatorsFromAssembly(typeof(DependencyInjection).Assembly, includeInternalTypes: true);
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<AuthService>();
        services.AddScoped<MakeAWish.Application.Invitations.InvitationService>();
        services.AddScoped<MakeAWish.Application.PasswordResets.PasswordResetService>();
        services.AddScoped<WishService>();
        services.AddScoped<WishListService>();
        services.AddScoped<UserService>();
        services.AddScoped<FriendshipService>();
        services.AddScoped<CircleService>();
        services.AddScoped<ListAccessService>();
        services.AddScoped<GiftService>();
        services.AddScoped<LinkPreviewService>();
        return services;
    }
}
