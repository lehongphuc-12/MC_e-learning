using MC_BE.Shared.Data;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
namespace MC_BE.Migrations;
[DbContext(typeof(SmartMcDbContext))]
[Migration("20261201070000_AddRefundOrders")]
public sealed class AddRefundOrders : Migration {
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.Sql(@"CREATE TABLE IF NOT EXISTS refund_orders (
 ""PaymentId"" integer PRIMARY KEY REFERENCES ""PAYMENT""(""PaymentID""),
 ""TicketId"" bigint UNIQUE NOT NULL REFERENCES support_requests(""Id""),
 ""Amount"" integer NOT NULL CHECK (""Amount"">0),
 ""Reference"" varchar(50) UNIQUE NOT NULL,
 ""Bin"" varchar(6) NOT NULL, ""Account"" varchar(25) NOT NULL, ""Holder"" varchar(120) NOT NULL,
 ""Status"" varchar(30) NOT NULL, approved_by integer, checked_at timestamptz
);
ALTER TABLE refund_orders ADD COLUMN IF NOT EXISTS reason varchar(1000) NOT NULL DEFAULT '';
");
    // Preserve financial records on rollback.
    protected override void Down(MigrationBuilder migrationBuilder) { }
}
