using MakeAWish.Domain.Entities;
using MakeAWish.Domain.Visibility;

namespace MakeAWish.Tests;

public class VisibilityPolicyTests
{
    [Theory]
    [InlineData(ListVisibility.Private)]
    [InlineData(ListVisibility.Public)]
    [InlineData(ListVisibility.Friends)]
    [InlineData(ListVisibility.Custom)]
    public void Owner_always_sees_own_list(ListVisibility visibility) =>
        Assert.True(VisibilityPolicy.CanView(visibility, new ViewerContext(IsOwner: true, IsExplicitlyDenied: true)));

    [Fact]
    public void Private_list_is_hidden_from_everyone_else() =>
        Assert.False(VisibilityPolicy.CanView(ListVisibility.Private,
            new ViewerContext(IsOwner: false, IsFriend: true, IsExplicitlyAllowed: true)));

    [Fact]
    public void Public_list_is_visible_to_any_user() =>
        Assert.True(VisibilityPolicy.CanView(ListVisibility.Public, new ViewerContext(IsOwner: false)));

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, false)]
    public void Friends_list_requires_friendship(bool isFriend, bool expected) =>
        Assert.Equal(expected, VisibilityPolicy.CanView(ListVisibility.Friends, new ViewerContext(false, IsFriend: isFriend)));

    [Theory]
    [InlineData(true, true)]
    [InlineData(false, false)]
    public void Custom_list_requires_explicit_allow(bool allowed, bool expected) =>
        Assert.Equal(expected, VisibilityPolicy.CanView(ListVisibility.Custom, new ViewerContext(false, IsExplicitlyAllowed: allowed)));

    [Theory]
    [InlineData(ListVisibility.Public)]
    [InlineData(ListVisibility.Friends)]
    [InlineData(ListVisibility.Custom)]
    public void Deny_always_wins_over_everything(ListVisibility visibility) =>
        Assert.False(VisibilityPolicy.CanView(visibility,
            new ViewerContext(IsOwner: false, IsFriend: true, IsExplicitlyAllowed: true, IsExplicitlyDenied: true)));
}
