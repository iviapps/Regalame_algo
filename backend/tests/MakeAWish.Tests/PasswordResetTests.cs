using MakeAWish.Application.PasswordResets;
using MakeAWish.Domain.Entities;

namespace MakeAWish.Tests;

public class PasswordResetTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 12, 0, 0, TimeSpan.Zero);

    [Fact]
    public void Valid_link_has_no_problem() =>
        Assert.Null(PasswordResetService.Problem(new PasswordReset { ExpiresAt = Now.AddMinutes(30) }, Now));

    [Fact]
    public void Missing_used_revoked_and_expired_links_are_rejected()
    {
        Assert.Contains("no es válido", PasswordResetService.Problem(null, Now));
        Assert.Contains("ya se usó", PasswordResetService.Problem(new PasswordReset { ExpiresAt = Now.AddMinutes(30), UsedAt = Now }, Now));
        Assert.Contains("se anuló", PasswordResetService.Problem(new PasswordReset { ExpiresAt = Now.AddMinutes(30), RevokedAt = Now }, Now));
        Assert.Contains("caducado", PasswordResetService.Problem(new PasswordReset { ExpiresAt = Now }, Now));
    }
}
