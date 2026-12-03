using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MakeAWish.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class ImagesAsLinks : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Las fotos alojadas por la app (SeaweedFS/R2) dejan de existir: se quitan las que no son enlaces https.
            migrationBuilder.Sql("DELETE FROM wish_images WHERE \"Url\" NOT LIKE 'https://%';");

            migrationBuilder.DropColumn(
                name: "StorageKey",
                table: "wish_images");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "StorageKey",
                table: "wish_images",
                type: "character varying(300)",
                maxLength: 300,
                nullable: false,
                defaultValue: "");
        }
    }
}
