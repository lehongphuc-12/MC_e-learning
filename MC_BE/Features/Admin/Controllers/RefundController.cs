using Microsoft.Extensions.DependencyInjection;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using System.Text.Encodings.Web;
using System.Net.Http.Json;
using MC_BE.Core.DTOs;
using MC_BE.Shared.Data;
using MC_BE.Shared.Services.Interfaces;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace MC_BE.Features.Admin.Controllers;

public sealed class RefundRow {
    public int PaymentId {get;set;}
    public long TicketId {get;set;}
    public int Amount {get;set;}
    public string Reference {get;set;} = "";
    public string Bin {get;set;} = "";
    public string Account {get;set;} = "";
    public string Holder {get;set;} = "";
    public string Status {get;set;} = "";
    public string Reason {get;set;} = "";
}
public sealed record RefundDecision(string Reason, string Note);
public sealed record RefundBank(string Bin, string Account, string Holder);
public sealed record RefundApproval(string Bin, string Account, string Holder, string? Note);

[ApiController, Authorize, ResponseCache(NoStore=true, Location=ResponseCacheLocation.None), Route("api/support-requests/{id:long}/refund")]
public sealed class RefundController(SmartMcDbContext db, IAdminPaymentService payments, RefundProcessor processor, IPaymentService recovery) : ControllerBase {
    int UserId => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var x) ? x : 0;
    bool Admin => User.IsInRole("Admin");
    [HttpGet]
    public async Task<IActionResult> Detail(long id) {
        if (!await db.SupportRequests.AnyAsync(t=>t.Id==id && (Admin || t.RequesterUserId==UserId))) return NotFound();
        var ticket = await db.SupportRequests.AsNoTracking().SingleAsync(t=>t.Id==id);
        var payment = Admin && ticket.RelatedPaymentId.HasValue ? await db.Payments.AsNoTracking().Where(p=>p.PaymentId==ticket.RelatedPaymentId.Value && p.LearnerId==ticket.RequesterUserId).Select(p=>new { p.PaymentId,p.Amount,p.Status }).SingleOrDefaultAsync() : null;
        return Ok(new { data = await processor.Find(id), enabled = processor.Enabled, payment });
    }
    [HttpPost("request-bank"), Authorize(Roles="Admin")]
    public async Task<IActionResult> RequestBank(long id, RefundDecision decision) {
        var t=await db.SupportRequests.AsNoTracking().SingleOrDefaultAsync(x=>x.Id==id);
        if(t?.RelatedPaymentId is not long pid || pid>int.MaxValue || pid<=0 || t.Category!="PAYMENT") return BadRequest("Yêu cầu phải liên kết giao dịch.");
        var p=await db.Payments.AsNoTracking().SingleOrDefaultAsync(x=>x.PaymentId==pid && x.LearnerId==t.RequesterUserId);
        if(p==null || p.Status=="REFUNDED" || p.Currency!="VND" || p.PaymentMethod!="PAYOS" || p.Amount<=0 || p.Amount>int.MaxValue || p.Amount!=decimal.Truncate(p.Amount)) return BadRequest("Chỉ hỗ trợ giao dịch PAYOS bằng VND chưa hoàn tiền.");
        var verified=await payments.RetrievePayOsInformationAsync(UserId,p.PaymentId);
        if(!verified.Success || verified.Data is not { } v || !string.Equals(v.Status,"PAID",StringComparison.OrdinalIgnoreCase) || v.AmountPaid!=p.Amount || v.AmountRemaining!=0 || v.Amount!=p.Amount || v.OrderCode.ToString()!=p.MerchantTxnRef) return BadRequest("payOS chưa xác nhận nhận đủ tiền. Không thể hoàn tiền.");
        if(decision.Reason is not ("DUPLICATE" or "ACCESS_FAILURE" or "POLICY") || string.IsNullOrWhiteSpace(decision.Note) || decision.Note.Length>900) return BadRequest("Chọn lý do và ghi rõ căn cứ hoàn tiền.");
        if(t.Status is "RESOLVED" or "CLOSED") return BadRequest("Yêu cầu đã đóng.");
        var items=await db.PaymentItems.AsNoTracking().Where(i=>i.PaymentId==p.PaymentId).Select(i=>new {i.CourseId,i.EnrollmentId}).ToListAsync();
        if(items.Count==0) return BadRequest("Giao dịch không có khóa học.");
        if(decision.Reason=="DUPLICATE") {
            foreach(var item in items) if(!await db.PaymentItems.AnyAsync(i=>i.CourseId==item.CourseId && i.PaymentId!=p.PaymentId && i.Payment.LearnerId==p.LearnerId && i.Payment.Status=="SUCCESS" && i.Enrollment.Status=="ACTIVE" && (i.Enrollment.ExpiresAt==null || i.Enrollment.ExpiresAt>DateTime.UtcNow))) return BadRequest("Không đủ căn cứ hoàn toàn bộ giao dịch trùng.");
        }
        if(decision.Reason=="ACCESS_FAILURE") {
            try { var sync = await recovery.SyncMyPaymentAsync(p.LearnerId,p.PaymentId); if (!sync.Success) return BadRequest("Chưa xác minh được kết quả khôi phục."); } catch { return BadRequest("Khôi phục gặp lỗi; cần kiểm tra kỹ thuật trước khi xét hoàn tiền theo chính sách."); }
            var ids=items.Select(i=>i.EnrollmentId).ToArray();
            if(await db.Enrollments.AnyAsync(e=>ids.Contains(e.EnrollmentId) && e.Status=="ACTIVE" && (e.ExpiresAt==null || e.ExpiresAt>DateTime.UtcNow))) return BadRequest("Đã có quyền học; không hoàn tiền vì lỗi cấp quyền.");
        }
        await using var tx = await db.Database.BeginTransactionAsync();
        if (await processor.Find(id) != null) return Conflict("Yêu cầu đã có hồ sơ hoàn tiền.");
        var reason=decision.Reason+": "+decision.Note.Trim();
        var reference="rf"+Guid.NewGuid().ToString("N");
        var inserted = await db.Database.ExecuteSqlInterpolatedAsync($"INSERT INTO refund_orders (\"PaymentId\",\"TicketId\",\"Amount\",\"Reference\",\"Bin\",\"Account\",\"Holder\",\"Status\",reason) VALUES ({p.PaymentId},{id},{(int)p.Amount},{reference},'','','','WAITING_BANK_INFO',{reason}) ON CONFLICT DO NOTHING");
        if(inserted != 1) return Conflict("Giao dịch đã có yêu cầu hoàn tiền khác.");
        if (await db.SupportRequests.Where(x=>x.Id==id && x.Status!="CLOSED" && x.Status!="RESOLVED").ExecuteUpdateAsync(u=>u.SetProperty(x=>x.Status,"WAITING_FOR_USER").SetProperty(x=>x.UpdatedAt,DateTime.UtcNow)) != 1) return Conflict("Yêu cầu đã đóng.");
        await tx.CommitAsync();
        return await Detail(id);
    }
    [HttpPost("recover"), Authorize(Roles="Admin")]
    public async Task<IActionResult> Recover(long id) {
        var t=await db.SupportRequests.AsNoTracking().SingleOrDefaultAsync(x=>x.Id==id && x.Category=="PAYMENT");
        if(t?.RelatedPaymentId is not long pid || pid<=0 || pid>int.MaxValue) return BadRequest("Thiếu giao dịch.");
        var r=await recovery.SyncMyPaymentAsync(t.RequesterUserId,(int)pid);
        if(!r.Success) return BadRequest("Chưa thể khôi phục giao dịch.");
        return await Detail(id);
    }
    [HttpPost("bank")]
    public async Task<IActionResult> Bank(long id, RefundBank input) {
        if(!await db.SupportRequests.AnyAsync(t=>t.Id==id && t.RequesterUserId==UserId)) return NotFound();
        if(input.Bin==null || input.Account==null || input.Holder==null || !System.Text.RegularExpressions.Regex.IsMatch(input.Bin,"^[0-9]{6}$") || !System.Text.RegularExpressions.Regex.IsMatch(input.Account,"^[0-9]{5,25}$") || string.IsNullOrWhiteSpace(input.Holder) || input.Holder.Length>120) return BadRequest("Thông tin ngân hàng không hợp lệ.");
        await using var tx=await db.Database.BeginTransactionAsync();
        var n=await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Bin\"={input.Bin},\"Account\"={input.Account},\"Holder\"={input.Holder.Trim()},\"Status\"='BANK_INFO_SUBMITTED' WHERE \"TicketId\"={id} AND \"Status\" IN ('WAITING_BANK_INFO','BANK_INFO_SUBMITTED')");
        if(n!=1) return Conflict("Không thể sửa thông tin lúc này."); await db.SupportRequests.Where(t=>t.Id==id && t.Status=="WAITING_FOR_USER").ExecuteUpdateAsync(u=>u.SetProperty(t=>t.Status,"IN_PROGRESS").SetProperty(t=>t.UpdatedAt,DateTime.UtcNow)); await tx.CommitAsync(); return await Detail(id);
    }
    [HttpPost("approve"), Authorize(Roles="Admin")]
    public async Task<IActionResult> Approve(long id, RefundApproval input) {
        if(UserId==0) return Unauthorized();
        if(!processor.Enabled) return BadRequest("Kênh chi chưa bật.");
        var r=await processor.Find(id); if(r==null) return NotFound();
        var v=await payments.RetrievePayOsInformationAsync(UserId,r.PaymentId);
        var p=await db.Payments.AsNoTracking().SingleAsync(x=>x.PaymentId==r.PaymentId);
        if(p.Status=="REFUNDED" || p.Amount!=r.Amount || !v.Success || v.Data is not {} remote || !string.Equals(remote.Status,"PAID",StringComparison.OrdinalIgnoreCase) || remote.AmountPaid!=r.Amount || remote.Amount!=r.Amount || remote.AmountRemaining!=0 || remote.OrderCode.ToString()!=p.MerchantTxnRef) return BadRequest("Giao dịch không đủ điều kiện.");
        if(r.Status!="BANK_INFO_SUBMITTED") return Conflict("Yêu cầu không còn chờ duyệt.");
        var reason=r.Reason;
        if(string.IsNullOrWhiteSpace(reason)) {
            if(string.IsNullOrWhiteSpace(input.Note) || input.Note.Length>900) return BadRequest("Cần xác nhận căn cứ hoàn tiền theo chính sách.");
            reason="POLICY: "+input.Note.Trim();
        }
        if(!reason.StartsWith("POLICY:") && !reason.StartsWith("ACCESS_FAILURE:") && !reason.StartsWith("DUPLICATE:")) return BadRequest("Căn cứ hoàn tiền không hợp lệ.");
        if(r.Reason.StartsWith("ACCESS_FAILURE:")) {
            var sync=await recovery.SyncMyPaymentAsync(p.LearnerId,p.PaymentId);
            if (!sync.Success) return BadRequest("Chưa xác minh được kết quả khôi phục.");
            if(await db.PaymentItems.AnyAsync(i=>i.PaymentId==p.PaymentId && i.Enrollment.Status=="ACTIVE" && (i.Enrollment.ExpiresAt==null || i.Enrollment.ExpiresAt>DateTime.UtcNow))) return BadRequest("Quyền học đã được khôi phục; không hoàn tiền vì lỗi cấp quyền.");
        }
        if(r.Reason.StartsWith("DUPLICATE:")) {
            var courses=await db.PaymentItems.Where(i=>i.PaymentId==p.PaymentId).Select(i=>i.CourseId).ToListAsync();
            foreach(var course in courses) if(!await db.PaymentItems.AnyAsync(i=>i.CourseId==course && i.PaymentId!=p.PaymentId && i.Payment.LearnerId==p.LearnerId && i.Payment.Status=="SUCCESS" && i.Enrollment.Status=="ACTIVE" && (i.Enrollment.ExpiresAt==null || i.Enrollment.ExpiresAt>DateTime.UtcNow))) return BadRequest("Không còn đủ căn cứ giao dịch trùng.");
        }
        await using var tx=await db.Database.BeginTransactionAsync();
        // Compare the exact destination reviewed by the administrator before freezing it.
        var n=await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='QUEUED', approved_by={UserId}, reason={reason} WHERE \"TicketId\"={id} AND \"Status\"='BANK_INFO_SUBMITTED' AND \"Bin\"={input.Bin} AND \"Account\"={input.Account} AND \"Holder\"={input.Holder}");
        if(n!=1) return Conflict("Thông tin đã thay đổi hoặc lệnh đã được duyệt.");
        await db.SupportRequests.Where(t=>t.Id==id).ExecuteUpdateAsync(u=>u.SetProperty(t=>t.Status,"IN_PROGRESS").SetProperty(t=>t.UpdatedAt,DateTime.UtcNow));
        await tx.CommitAsync(); return await Detail(id);
    }
    [HttpPost("retry"), Authorize(Roles="Admin")]
    public async Task<IActionResult> Retry(long id) {
        if(UserId==0) return Unauthorized();
        if(!processor.Enabled) return BadRequest("Kênh chi chưa bật.");
        var r=await processor.Find(id);
        if(r==null || r.Status!="REQUIRES_REVIEW") return Conflict("Lệnh không ở trạng thái cần xác minh.");
        try {
            if(!await processor.RequeueMissing(r)) return Conflict("Không thể gửi lại: lệnh đã tồn tại, số dư thiếu hoặc trạng thái đã thay đổi.");
        } catch (Exception ex) {
            HttpContext.RequestServices
                .GetRequiredService<ILogger<RefundController>>()
                .LogError(ex, "Refund retry failed. TicketId={TicketId}, PaymentId={PaymentId}, Reference={Reference}", id, r.PaymentId, r.Reference);
            return BadRequest("Không thể xác minh an toàn với payOS. Kiểm tra log Backend.");
        }
        return await Detail(id);
    }
    [HttpPost("reject"), Authorize(Roles="Admin")]
    public async Task<IActionResult> Reject(long id, RefundDecision decision) {
        if(string.IsNullOrWhiteSpace(decision.Note) || decision.Note.Length>900) return BadRequest("Cần lý do từ chối.");
        await using var tx=await db.Database.BeginTransactionAsync();
        var n=await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='REJECTED', approved_by={UserId} WHERE \"TicketId\"={id} AND \"Status\" IN ('WAITING_BANK_INFO','BANK_INFO_SUBMITTED')");
        if(n!=1) return Conflict();
        await db.SupportRequests.Where(t=>t.Id==id).ExecuteUpdateAsync(u=>u.SetProperty(t=>t.Status,"RESOLVED").SetProperty(t=>t.ResolutionNote,decision.Note).SetProperty(t=>t.ResolvedAt,(DateTime?)DateTime.UtcNow).SetProperty(t=>t.UpdatedAt,DateTime.UtcNow));
        await tx.CommitAsync(); return await Detail(id);
    }
}

public sealed class RefundProcessor(SmartMcDbContext db, IConfiguration config, IHttpClientFactory clients, ILogger<RefundProcessor> logger) {
    public bool Enabled => config.GetValue<bool>("PayOsPayout:Enabled") && new[]{"ClientId","ApiKey","ChecksumKey"}.All(k=>!string.IsNullOrWhiteSpace(config["PayOsPayout:"+k]));
    public Task<RefundRow?> Find(long id)=>db.Database.SqlQuery<RefundRow>($"SELECT \"PaymentId\",\"TicketId\",\"Amount\",\"Reference\",\"Bin\",\"Account\",\"Holder\",\"Status\",reason AS \"Reason\" FROM refund_orders WHERE \"TicketId\"={id}").SingleOrDefaultAsync();
    public Task<List<RefundRow>> Batch()=>db.Database.SqlQueryRaw<RefundRow>("SELECT \"PaymentId\",\"TicketId\",\"Amount\",\"Reference\",\"Bin\",\"Account\",\"Holder\",\"Status\",reason AS \"Reason\" FROM refund_orders WHERE \"Status\" IN ('QUEUED','PROCESSING','REQUIRES_REVIEW') ORDER BY checked_at NULLS FIRST LIMIT 30").ToListAsync();
    static object? Sort(JsonElement e)=>e.ValueKind switch {
        JsonValueKind.Object=>e.EnumerateObject().OrderBy(x=>x.Name,StringComparer.Ordinal).ToDictionary(x=>x.Name,x=>Sort(x.Value)),
        JsonValueKind.Array=>e.EnumerateArray().Select(Sort).ToArray(),
        JsonValueKind.String=>e.GetString(), JsonValueKind.Null=>null, _=>e
    };
    static string Encode(string s) => Uri.EscapeDataString(s)
        .Replace("%21", "!").Replace("%27", "'")
        .Replace("%28", "(").Replace("%29", ")").Replace("%2A", "*");
    string Sign(JsonElement e) {
        var opts=new JsonSerializerOptions {Encoder=JavaScriptEncoder.UnsafeRelaxedJsonEscaping};
        var text=string.Join("&",e.EnumerateObject().OrderBy(x=>x.Name,StringComparer.Ordinal).Select(x=>Encode(x.Name)+"="+Encode(x.Value.ValueKind switch {JsonValueKind.Null=>"",JsonValueKind.String=>x.Value.GetString()!,JsonValueKind.Object or JsonValueKind.Array=>JsonSerializer.Serialize(Sort(x.Value),opts),_=>x.Value.GetRawText()})));
        return Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(config["PayOsPayout:ChecksumKey"]!),Encoding.UTF8.GetBytes(text))).ToLowerInvariant();
    }
    async Task<JsonElement> Call(string path, object? body, string reference) {
        using var client=clients.CreateClient(); client.Timeout=TimeSpan.FromSeconds(20);
        using var req=new HttpRequestMessage(body==null?HttpMethod.Get:HttpMethod.Post,"https://api-merchant.payos.vn/v1/"+(path=="/balance"?"payouts-account/balance":"payouts"+path));
        req.Headers.Add("x-client-id",config["PayOsPayout:ClientId"]); req.Headers.Add("x-api-key",config["PayOsPayout:ApiKey"]);
        if(body!=null) {var json=JsonSerializer.SerializeToElement(body); req.Content=JsonContent.Create(json); req.Headers.Add("x-idempotency-key",reference); req.Headers.Add("x-signature",Sign(json));}
        using var resp=await client.SendAsync(req);
        logger.LogInformation("Payout HTTP {Method} {StatusCode}, Reference={Reference}", req.Method, (int)resp.StatusCode, reference);
        using var doc=JsonDocument.Parse(await resp.Content.ReadAsStringAsync());
        var root=doc.RootElement;
        var code=root.TryGetProperty("code",out var c) ? c.ToString() : "MISSING";
        logger.LogInformation("Payout result HTTP={HttpStatus}, Code={Code}, Reference={Reference}",(int)resp.StatusCode,code,reference);
        if(!resp.IsSuccessStatusCode || code!="00") {
            var desc = root.TryGetProperty("desc", out var d) && d.ValueKind == JsonValueKind.String ? d.GetString() : "No description";
            logger.LogWarning("Payout rejected: HTTP={HttpStatus}, Code={Code}, Description={Description}, Reference={Reference}", (int)resp.StatusCode, code, desc, reference);
            throw new InvalidOperationException($"Payout HTTP={(int)resp.StatusCode}, code={code}");
        }
        var data=root.GetProperty("data");
        var signature=resp.Headers.TryGetValues("x-signature",out var signatures) ? signatures.SingleOrDefault() : null;
        if(string.IsNullOrWhiteSpace(signature) && root.TryGetProperty("signature",out var sig) && sig.ValueKind==JsonValueKind.String) signature=sig.GetString();
        if (string.IsNullOrWhiteSpace(signature))
            throw new InvalidOperationException("Payout response signature missing");
        if (!string.Equals(Sign(data), signature, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("Payout response signature invalid");
        logger.LogInformation("Payout signature verified, Reference={Reference}", reference);
        return data.Clone();
    }
    public async Task<bool> RequeueMissing(RefundRow r) {
        var list=await Call("?referenceId="+Uri.EscapeDataString(r.Reference),null,r.Reference);
        if(list.GetProperty("payouts").GetArrayLength()!=0 || list.GetProperty("pagination").GetProperty("total").GetInt32()!=0 || list.GetProperty("pagination").GetProperty("hasMore").GetBoolean()) return false;
        var balance=await Call("/balance",null,r.Reference);
        if(!decimal.TryParse(balance.GetProperty("balance").ToString(),System.Globalization.NumberStyles.Number,System.Globalization.CultureInfo.InvariantCulture,out var available) || available<r.Amount) return false;
        if(!await db.Payments.AnyAsync(p=>p.PaymentId==r.PaymentId && p.Status=="SUCCESS" && p.Amount==r.Amount)) return false;
        return await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='QUEUED' WHERE \"TicketId\"={r.TicketId} AND \"Status\"='REQUIRES_REVIEW' AND \"Reference\"={r.Reference}") == 1;
    }
    public Task<int> MarkReview(long id) => db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='REQUIRES_REVIEW' WHERE \"TicketId\"={id} AND \"Status\"='PROCESSING'");
    public async Task Process(RefundRow r) {
        if(!Enabled) return;
        await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET checked_at=now() WHERE \"TicketId\"={r.TicketId}");
        JsonElement data;
        if(r.Status=="QUEUED") {
            var balance=await Call("/balance",null,r.Reference);
            if(!decimal.TryParse(balance.GetProperty("balance").ToString(),System.Globalization.NumberStyles.Number,System.Globalization.CultureInfo.InvariantCulture,out var available) || available<r.Amount) {
                logger.LogWarning("Payout insufficient balance, PaymentId={PaymentId}",r.PaymentId);
                return;
            }
            // Persist intent before dispatch; only one worker can ever submit this reference.
            if(await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='PROCESSING' WHERE \"TicketId\"={r.TicketId} AND \"Status\"='QUEUED'")!=1) return;
            try { data=await Call("",new {referenceId=r.Reference,amount=r.Amount,description="HOAN TIEN "+r.PaymentId,toBin=r.Bin,toAccountNumber=r.Account},r.Reference); }
            catch { await MarkReview(r.TicketId); throw; }
        } else {
            var list=await Call("?referenceId="+Uri.EscapeDataString(r.Reference),null,r.Reference);
            var matches=list.GetProperty("payouts").EnumerateArray().Where(x=>x.GetProperty("referenceId").GetString()==r.Reference).ToArray();
            if(matches.Length==0) {
                logger.LogWarning("Payout not found; no new transfer sent. Check payout channel and original request rejection. Reference={Reference}",r.Reference);
                await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='REQUIRES_REVIEW' WHERE \"TicketId\"={r.TicketId} AND \"Status\"='PROCESSING'");
                return;
            }
            if(matches.Length!=1) { logger.LogWarning("Unexpected payout match count {Count}, Reference={Reference}", matches.Length,r.Reference); await MarkReview(r.TicketId); return; } data=matches[0];
        }
        if(data.GetProperty("referenceId").GetString()!=r.Reference) { await MarkReview(r.TicketId); return; }
        var txs=data.GetProperty("transactions"); if(txs.GetArrayLength()!=1) { await MarkReview(r.TicketId); return; } var t=txs[0];
        if(t.GetProperty("referenceId").GetString()!=r.Reference || t.GetProperty("amount").GetInt32()!=r.Amount || t.GetProperty("toBin").GetString()!=r.Bin || t.GetProperty("toAccountNumber").GetString()!=r.Account) { await MarkReview(r.TicketId); return; }
        var state=t.GetProperty("state").GetString();
        logger.LogInformation("Refund PaymentId={PaymentId}, Reference={Reference}, State={State}",r.PaymentId,r.Reference,state);
        if(state is "FAILED" or "CANCELLED" or "REJECTED") {
            await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='REQUIRES_REVIEW' WHERE \"TicketId\"={r.TicketId} AND \"Status\"='PROCESSING'");
            return;
        }
        if(state is "PROCESSING" or "PENDING") {
            await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='PROCESSING' WHERE \"TicketId\"={r.TicketId} AND \"Status\"='REQUIRES_REVIEW'");
            return;
        }
        if(state!="SUCCEEDED") {
            // Do not assume an unknown provider state means success or retry the payout.
            logger.LogWarning("Payout not confirmed, Reference={Reference}, State={State}",r.Reference,state);
            await MarkReview(r.TicketId);
            return;
        }
        await using var transaction=await db.Database.BeginTransactionAsync();
        if(await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='REFUNDED' WHERE \"TicketId\"={r.TicketId} AND \"Status\" IN ('PROCESSING','REQUIRES_REVIEW')")!=1) return;
        var p=await db.Payments.Include(x=>x.Items).ThenInclude(x=>x.Enrollment).SingleAsync(x=>x.PaymentId==r.PaymentId);
        p.Status="REFUNDED"; p.UpdatedAt=DateTime.UtcNow;
        var refundedItemIds=p.Items.Select(i=>i.PaymentItemId).ToArray();
        foreach(var item in p.Items) {
            if(!await db.PaymentItems.AnyAsync(x=>x.EnrollmentId==item.EnrollmentId && x.PaymentId!=p.PaymentId && x.Payment.Status=="SUCCESS") && !await db.CourseAccessGrants.AnyAsync(g=>g.LearnerId==p.LearnerId && g.CourseId==item.CourseId && g.Status=="ACTIVE" && (g.ExpiresAt==null || g.ExpiresAt>DateTime.UtcNow) && (g.SourcePaymentItemId==null || !refundedItemIds.Contains(g.SourcePaymentItemId.Value)))) {item.Enrollment.Status="EXPIRED"; item.Enrollment.ExpiresAt=DateTime.UtcNow; item.Enrollment.UpdatedAt=DateTime.UtcNow;}
            await db.CourseAccessGrants.Where(g=>g.SourcePaymentItemId==item.PaymentItemId && g.Status=="ACTIVE").ExecuteUpdateAsync(s=>s.SetProperty(g=>g.Status,"REVOKED").SetProperty(g=>g.RevokedAt,(DateTime?)DateTime.UtcNow).SetProperty(g=>g.RevocationReason,"REFUND"));
        }
        var ticket=await db.SupportRequests.SingleAsync(x=>x.Id==r.TicketId); ticket.Status="RESOLVED"; ticket.ResolutionNote="Đã hoàn tiền qua payOS: "+r.Reference; ticket.UpdatedAt=DateTime.UtcNow; ticket.ResolvedAt=DateTime.UtcNow;
        await db.SaveChangesAsync(); await transaction.CommitAsync();
    }
}
public sealed class RefundWorker(IServiceScopeFactory scopes, ILogger<RefundWorker> logger) : BackgroundService {
    protected override async Task ExecuteAsync(CancellationToken token) {
        logger.LogInformation("RefundWorker started");
        while (!token.IsCancellationRequested) {
            try {
                using var scope = scopes.CreateScope();
                var service = scope.ServiceProvider.GetRequiredService<RefundProcessor>();
                if (!service.Enabled) {
                    logger.LogWarning("RefundWorker skipped: PayOsPayout disabled or credentials missing");
                } else {
                    var rows = await service.Batch();
                    foreach (var r in rows) {
                        if (token.IsCancellationRequested) break;
                        try {
                            using var itemScope = scopes.CreateScope();
                            logger.LogInformation("Refund processing PaymentId={PaymentId}, Reference={Reference}, Status={Status}", r.PaymentId, r.Reference, r.Status);
                            await itemScope.ServiceProvider.GetRequiredService<RefundProcessor>().Process(r);
                        } catch (Exception ex) {
                            logger.LogWarning(ex, "Refund requires reconciliation: PaymentId={PaymentId}, Reference={Reference}", r.PaymentId, r.Reference);
                            try {
                                using var reviewScope = scopes.CreateScope();
                                await reviewScope.ServiceProvider.GetRequiredService<RefundProcessor>().MarkReview(r.TicketId);
                            } catch (Exception reviewEx) {
                                logger.LogError(reviewEx, "Cannot mark refund for review: Reference={Reference}", r.Reference);
                            }
                        }
                    }
                }
            } catch (Exception ex) {
                logger.LogWarning(ex, "Refund scan unavailable");
            }
            try { await Task.Delay(TimeSpan.FromSeconds(60), token); }
            catch (OperationCanceledException) when (token.IsCancellationRequested) { break; }
        }
    }
}
