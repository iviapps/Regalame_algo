using MakeAWish.Application.Wishes;

namespace MakeAWish.Tests;

public class WishCategoryTests
{
    private static WishUpsertRequest Request(string? category) =>
        new("Auriculares", null, null, null, null, null, null, null, null, null, null, category);

    [Theory]
    [InlineData(null)]
    [InlineData("tecnologia")]
    [InlineData("cuidado-personal")]
    public void Accepts_valid_categories(string? category) =>
        Assert.True(new WishUpsertValidator().Validate(Request(category)).IsValid);

    [Theory]
    [InlineData("Tecnología")]
    [InlineData("<script>")]
    [InlineData("una-categoria-con-un-nombre-larguisimo")]
    public void Rejects_invalid_categories(string category) =>
        Assert.False(new WishUpsertValidator().Validate(Request(category)).IsValid);
}
