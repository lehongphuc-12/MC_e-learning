using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace MC_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddForumPostModeration : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "forum_post_moderations",
                columns: table => new
                {
                    ModerationID = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    PostID = table.Column<int>(type: "integer", nullable: false),
                    AuthorID = table.Column<int>(type: "integer", nullable: false),
                    AdminID = table.Column<int>(type: "integer", nullable: false),
                    ReportID = table.Column<int>(type: "integer", nullable: true),
                    ActionType = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: false),
                    Reason = table.Column<string>(type: "character varying(1000)", maxLength: 1000, nullable: false),
                    PostTitle = table.Column<string>(type: "character varying(255)", maxLength: 255, nullable: false),
                    PostContentSnapshot = table.Column<string>(type: "text", nullable: false),
                    PostImageUrlSnapshot = table.Column<string>(type: "text", nullable: true),
                    PostCreatedAtSnapshot = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    ActionAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false, defaultValueSql: "CURRENT_TIMESTAMP"),
                    AppealMessage = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    AppealedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    AppealStatus = table.Column<string>(type: "character varying(20)", maxLength: 20, nullable: true),
                    AppealReviewedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    AppealReviewedByAdminID = table.Column<int>(type: "integer", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_forum_post_moderations", x => x.ModerationID);
                    table.ForeignKey(
                        name: "FK_forum_post_moderations_forum_posts_PostID",
                        column: x => x.PostID,
                        principalTable: "forum_posts",
                        principalColumn: "PostID",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_forum_post_moderations_forum_reports_ReportID",
                        column: x => x.ReportID,
                        principalTable: "forum_reports",
                        principalColumn: "ReportID",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_forum_post_moderations_users_AdminID",
                        column: x => x.AdminID,
                        principalTable: "users",
                        principalColumn: "UserID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_forum_post_moderations_users_AppealReviewedByAdminID",
                        column: x => x.AppealReviewedByAdminID,
                        principalTable: "users",
                        principalColumn: "UserID",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_forum_post_moderations_users_AuthorID",
                        column: x => x.AuthorID,
                        principalTable: "users",
                        principalColumn: "UserID",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateIndex(
                name: "IX_forum_post_moderations_ActionAt",
                table: "forum_post_moderations",
                column: "ActionAt");

            migrationBuilder.CreateIndex(
                name: "IX_forum_post_moderations_AdminID",
                table: "forum_post_moderations",
                column: "AdminID");

            migrationBuilder.CreateIndex(
                name: "IX_forum_post_moderations_AppealReviewedByAdminID",
                table: "forum_post_moderations",
                column: "AppealReviewedByAdminID");

            migrationBuilder.CreateIndex(
                name: "IX_forum_post_moderations_AppealStatus",
                table: "forum_post_moderations",
                column: "AppealStatus");

            migrationBuilder.CreateIndex(
                name: "IX_forum_post_moderations_AuthorID",
                table: "forum_post_moderations",
                column: "AuthorID");

            migrationBuilder.CreateIndex(
                name: "IX_forum_post_moderations_PostID",
                table: "forum_post_moderations",
                column: "PostID");

            migrationBuilder.CreateIndex(
                name: "IX_forum_post_moderations_ReportID",
                table: "forum_post_moderations",
                column: "ReportID");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "forum_post_moderations");
        }
    }
}
