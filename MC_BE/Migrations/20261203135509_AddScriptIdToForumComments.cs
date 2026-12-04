using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MC_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddScriptIdToForumComments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "ScriptID",
                table: "forum_comments",
                type: "integer",
                nullable: true);

            migrationBuilder.CreateIndex(
                name: "IX_forum_comments_ScriptID",
                table: "forum_comments",
                column: "ScriptID");

            migrationBuilder.AddForeignKey(
                name: "FK_forum_comments_speaking_scripts_ScriptID",
                table: "forum_comments",
                column: "ScriptID",
                principalTable: "speaking_scripts",
                principalColumn: "ScriptID",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_forum_comments_speaking_scripts_ScriptID",
                table: "forum_comments");

            migrationBuilder.DropIndex(
                name: "IX_forum_comments_ScriptID",
                table: "forum_comments");

            migrationBuilder.DropColumn(
                name: "ScriptID",
                table: "forum_comments");
        }
    }
}
