using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MakeAWish.Infrastructure.Persistence.Migrations
{
    /// <inheritdoc />
    public partial class AddGifting : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "wish_favorites",
                columns: table => new
                {
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    WishId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_wish_favorites", x => new { x.UserId, x.WishId });
                    table.ForeignKey(
                        name: "FK_wish_favorites_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_wish_favorites_wishes_WishId",
                        column: x => x.WishId,
                        principalTable: "wishes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "wish_reservations",
                columns: table => new
                {
                    WishId = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CreatedAt = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_wish_reservations", x => x.WishId);
                    table.ForeignKey(
                        name: "FK_wish_reservations_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_wish_reservations_wishes_WishId",
                        column: x => x.WishId,
                        principalTable: "wishes",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_wish_favorites_WishId",
                table: "wish_favorites",
                column: "WishId");

            migrationBuilder.CreateIndex(
                name: "IX_wish_reservations_UserId",
                table: "wish_reservations",
                column: "UserId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "wish_favorites");

            migrationBuilder.DropTable(
                name: "wish_reservations");
        }
    }
}
