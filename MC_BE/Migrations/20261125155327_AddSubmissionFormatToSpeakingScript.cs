using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace MC_BE.Migrations
{
    /// <inheritdoc />
    public partial class AddSubmissionFormatToSpeakingScript : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "SubmissionFormat",
                table: "speaking_scripts",
                type: "character varying(20)",
                maxLength: 20,
                nullable: false,
                defaultValue: "Audio");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "SubmissionFormat",
                table: "speaking_scripts");
        }
    }
}
