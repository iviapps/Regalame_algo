using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MakeAWish.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddTourFlag : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<bool>(
                name: "TourCompleted",
                table: "users",
                type: "boolean",
                nullable: false,
                defaultValue: false);

            // Quien ya usaba la app no debe ver el recorrido de nuevo.
            migrationBuilder.Sql("UPDATE users SET \"TourCompleted\" = TRUE WHERE \"OnboardingCompleted\" = TRUE;");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TourCompleted",
                table: "users");
        }
    }
}
