using MakeAWish.Application.Auth;
using MakeAWish.Application.Circles;
using MakeAWish.Application.Friends;
using MakeAWish.Application.Lists;
using MakeAWish.Application.Users;
using MakeAWish.Application.Wishes;
using Microsoft.AspNetCore.Mvc;

namespace MakeAWish.Api.Endpoints;

public static class Endpoints
{
    public const string AuthRateLimit = "auth";
    public const string PreviewRateLimit = "preview";

    public static void MapApi(this WebApplication app)
    {
        var api = app.MapGroup("/api");

        // --- Autenticación (anónimo, con límite de intentos) ---
        var auth = api.MapGroup("/auth").WithTags("Auth").RequireRateLimiting(AuthRateLimit);
        auth.MapPost("/register", (RegisterRequest req, AuthService s, CancellationToken ct) => s.RegisterAsync(req, ct));
        auth.MapPost("/login", (LoginRequest req, AuthService s, CancellationToken ct) => s.LoginAsync(req, ct));
        auth.MapPost("/refresh", (RefreshRequest req, AuthService s, CancellationToken ct) => s.RefreshAsync(req, ct));
        auth.MapPost("/logout", async (RefreshRequest req, AuthService s, CancellationToken ct) =>
        {
            await s.LogoutAsync(req, ct);
            return Results.NoContent();
        });

        // --- Todo lo demás requiere sesión ---
        var secured = api.MapGroup("").RequireAuthorization();

        var me = secured.MapGroup("/me").WithTags("Me");
        me.MapGet("", (AuthService s, CancellationToken ct) => s.MeAsync(ct));
        me.MapPatch("", (UpdateProfileRequest req, AuthService s, CancellationToken ct) => s.UpdateProfileAsync(req, ct));

        var wishes = secured.MapGroup("/wishes").WithTags("Wishes");
        wishes.MapGet("", ([AsParameters] WishQuery q, WishService s, CancellationToken ct) => s.SearchAsync(q, ct));
        wishes.MapGet("/tags", (WishService s, CancellationToken ct) => s.GetMyTagsAsync(ct));
        wishes.MapGet("/{id:guid}", (Guid id, WishService s, CancellationToken ct) => s.GetAsync(id, ct));
        wishes.MapPost("", async (WishUpsertRequest req, WishService s, CancellationToken ct) =>
        {
            var wish = await s.CreateAsync(req, ct);
            return Results.Created($"/api/wishes/{wish.Id}", wish);
        });
        wishes.MapPut("/{id:guid}", (Guid id, WishUpsertRequest req, WishService s, CancellationToken ct) => s.UpdateAsync(id, req, ct));
        wishes.MapDelete("/{id:guid}", async (Guid id, WishService s, CancellationToken ct) =>
        {
            await s.DeleteAsync(id, ct);
            return Results.NoContent();
        });
        // --- Rellenar un deseo desde un enlace (fase 4). Descarga páginas externas: límite propio. ---
        wishes.MapPost("/link-preview", (LinkPreviewRequest req, LinkPreviewService s, CancellationToken ct) => s.PreviewAsync(req, ct))
            .RequireRateLimiting(PreviewRateLimit);
        wishes.MapPost("/{id:guid}/images/from-url", async (Guid id, ImageFromUrlRequest req, WishService s, CancellationToken ct) =>
            {
                var image = await s.AddImageFromUrlAsync(id, req.Url, ct);
                return Results.Created($"/api/wishes/{id}/images/{image.Id}", image);
            })
            .RequireRateLimiting(PreviewRateLimit);

        wishes.MapPost("/{id:guid}/images", async (Guid id, IFormFile file, WishService s, CancellationToken ct) =>
            {
                await using var stream = file.OpenReadStream();
                var image = await s.AddImageAsync(id, stream, file.ContentType, file.Length, ct);
                return Results.Created($"/api/wishes/{id}/images/{image.Id}", image);
            })
            .DisableAntiforgery() // API con JWT en cabecera: no hay cookies que falsificar.
            .WithMetadata(new RequestSizeLimitAttribute(6 * 1024 * 1024));
        // --- Reservas ocultas y favoritos (fase 3) ---
        wishes.MapPut("/{id:guid}/reservation", async (Guid id, GiftService s, CancellationToken ct) =>
        {
            await s.ReserveAsync(id, ct);
            return Results.NoContent();
        });
        wishes.MapDelete("/{id:guid}/reservation", async (Guid id, GiftService s, CancellationToken ct) =>
        {
            await s.UnreserveAsync(id, ct);
            return Results.NoContent();
        });
        wishes.MapPut("/{id:guid}/favorite", async (Guid id, GiftService s, CancellationToken ct) =>
        {
            await s.AddFavoriteAsync(id, ct);
            return Results.NoContent();
        });
        wishes.MapDelete("/{id:guid}/favorite", async (Guid id, GiftService s, CancellationToken ct) =>
        {
            await s.RemoveFavoriteAsync(id, ct);
            return Results.NoContent();
        });

        wishes.MapDelete("/{id:guid}/images/{imageId:guid}", async (Guid id, Guid imageId, WishService s, CancellationToken ct) =>
        {
            await s.DeleteImageAsync(id, imageId, ct);
            return Results.NoContent();
        });

        var lists = secured.MapGroup("/lists").WithTags("Lists");
        lists.MapGet("", (WishListService s, CancellationToken ct) => s.GetMineAsync(ct));
        lists.MapGet("/{id:guid}", (Guid id, WishListService s, CancellationToken ct) => s.GetAsync(id, ct));
        lists.MapPost("", async (WishListUpsertRequest req, WishListService s, CancellationToken ct) =>
        {
            var list = await s.CreateAsync(req, ct);
            return Results.Created($"/api/lists/{list.Id}", list);
        });
        lists.MapPut("/{id:guid}", (Guid id, WishListUpsertRequest req, WishListService s, CancellationToken ct) => s.UpdateAsync(id, req, ct));
        lists.MapDelete("/{id:guid}", async (Guid id, WishListService s, CancellationToken ct) =>
        {
            await s.DeleteAsync(id, ct);
            return Results.NoContent();
        });
        lists.MapPost("/{id:guid}/wishes", async (Guid id, AddWishToListRequest req, WishListService s, CancellationToken ct) =>
        {
            await s.AddWishAsync(id, req, ct);
            return Results.NoContent();
        });
        lists.MapDelete("/{id:guid}/wishes/{wishId:guid}", async (Guid id, Guid wishId, WishListService s, CancellationToken ct) =>
        {
            await s.RemoveWishAsync(id, wishId, ct);
            return Results.NoContent();
        });
        lists.MapPut("/{id:guid}/order", async (Guid id, ReorderListRequest req, WishListService s, CancellationToken ct) =>
        {
            await s.ReorderAsync(id, req, ct);
            return Results.NoContent();
        });

        // --- Amistades (fase 2) ---
        var friends = secured.MapGroup("/friends").WithTags("Friends");
        friends.MapGet("", (FriendshipService s, CancellationToken ct) => s.GetFriendsAsync(ct));
        friends.MapGet("/requests", (FriendshipService s, CancellationToken ct) => s.GetRequestsAsync(ct));
        friends.MapPost("/requests", async (SendFriendRequest req, FriendshipService s, CancellationToken ct) =>
        {
            var request = await s.SendRequestAsync(req, ct);
            return Results.Created($"/api/friends/requests/{request.Id}", request);
        });
        friends.MapPost("/requests/{id:guid}/accept", async (Guid id, FriendshipService s, CancellationToken ct) =>
        {
            await s.AcceptRequestAsync(id, ct);
            return Results.NoContent();
        });
        // Rechazar una solicitud recibida o cancelar una enviada.
        friends.MapDelete("/requests/{id:guid}", async (Guid id, FriendshipService s, CancellationToken ct) =>
        {
            await s.DeleteRequestAsync(id, ct);
            return Results.NoContent();
        });
        friends.MapDelete("/{userId:guid}", async (Guid userId, FriendshipService s, CancellationToken ct) =>
        {
            await s.RemoveFriendAsync(userId, ct);
            return Results.NoContent();
        });

        // --- Círculos (fase 2) ---
        var circles = secured.MapGroup("/circles").WithTags("Circles");
        circles.MapGet("", (CircleService s, CancellationToken ct) => s.GetMineAsync(ct));
        circles.MapPost("", async (CircleUpsertRequest req, CircleService s, CancellationToken ct) =>
        {
            var circle = await s.CreateAsync(req, ct);
            return Results.Created($"/api/circles/{circle.Id}", circle);
        });
        circles.MapPut("/{id:guid}", (Guid id, CircleUpsertRequest req, CircleService s, CancellationToken ct) => s.UpdateAsync(id, req, ct));
        circles.MapDelete("/{id:guid}", async (Guid id, CircleService s, CancellationToken ct) =>
        {
            await s.DeleteAsync(id, ct);
            return Results.NoContent();
        });
        circles.MapPut("/{id:guid}/members", (Guid id, SetCircleMembersRequest req, CircleService s, CancellationToken ct) => s.SetMembersAsync(id, req, ct));

        // --- Quién ve cada lista (fase 2) ---
        lists.MapGet("/{id:guid}/access", (Guid id, ListAccessService s, CancellationToken ct) => s.GetAsync(id, ct));
        lists.MapPut("/{id:guid}/access", (Guid id, SetListAccessRequest req, ListAccessService s, CancellationToken ct) => s.SetAsync(id, req, ct));

        var users = secured.MapGroup("/users").WithTags("Users");
        users.MapGet("", (string? q, UserService s, CancellationToken ct) => s.SearchAsync(q, ct));
        users.MapGet("/{username}", (string username, UserService s, CancellationToken ct) => s.GetByUsernameAsync(username, ct));
        users.MapGet("/{username}/lists", async (string username, UserService users, WishListService lists, CancellationToken ct) =>
        {
            var user = await users.GetByUsernameAsync(username, ct);
            return await lists.GetByUserAsync(user.Id, ct);
        });
    }
}
