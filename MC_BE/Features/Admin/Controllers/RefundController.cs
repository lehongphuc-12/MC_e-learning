using Microsoft.Extensions.DependencyInjection;
using System.Security.Claims;
using System.Text.Json;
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
    internal static bool RequiresUnused(string reason) => reason.StartsWith("WRONG_COURSE:") || reason.StartsWith("UNUSED:") || reason.StartsWith("POLICY:");
    internal static async Task<bool> IsUnused(SmartMcDbContext db, int paymentId) {
        var items = db.PaymentItems.Where(i => i.PaymentId == paymentId);
        if (!await items.AnyAsync()) return false;
        var ids = items.Select(i => i.EnrollmentId);
        var courses = items.Select(i => i.CourseId);
        var learners = items.Select(i => i.Payment.LearnerId);
        if (await db.Enrollments.AnyAsync(e => ids.Contains(e.EnrollmentId) && e.CompletionPercentage > 0)) return false;
        if (await db.LessonProgresses.AnyAsync(l => ids.Contains(l.EnrollmentId) && (l.Status != MC_BE.Core.Enums.LessonProgressStatus.NOT_STARTED || l.IsCompleted || l.LastPositionSeconds > 0 || l.TimeSpentSeconds > 0 || l.TimeSpentMinutes > 0 || l.LastAccessedAt != null || l.CompletedAt != null))) return false;
        return !await db.QuizAttempts.AnyAsync(a => learners.Contains(a.UserId) && a.Quiz.CourseId.HasValue && courses.Contains(a.Quiz.CourseId.Value));
    }
    [HttpGet]
    public async Task<IActionResult> Detail(long id) {
        if (!await db.SupportRequests.AnyAsync(t=>t.Id==id && (Admin || t.RequesterUserId==UserId))) return NotFound();
        var ticket = await db.SupportRequests.AsNoTracking().SingleAsync(t=>t.Id==id);
        var payment = Admin && ticket.RelatedPaymentId.HasValue ? await db.Payments.AsNoTracking().Where(p=>p.PaymentId==ticket.RelatedPaymentId.Value && p.LearnerId==ticket.RequesterUserId).Select(p=>new { p.PaymentId,p.Amount,p.Status }).SingleOrDefaultAsync() : null;
        return Ok(new { data = await processor.Find(id), enabled = processor.Enabled && processor.DispatchEnabled, payment });
    }
    [HttpPost("request-bank"), Authorize(Roles="Admin")]
    public async Task<IActionResult> RequestBank(long id, RefundDecision decision) {
        var t=await db.SupportRequests.AsNoTracking().SingleOrDefaultAsync(x=>x.Id==id);
        if(t?.RelatedPaymentId is not long pid || pid>int.MaxValue || pid<=0 || t.Category!="PAYMENT") return BadRequest("Yêu cầu phải liên kết giao dịch.");
        var p=await db.Payments.AsNoTracking().SingleOrDefaultAsync(x=>x.PaymentId==pid && x.LearnerId==t.RequesterUserId);
        if(p==null || p.Status=="REFUNDED" || p.Currency!="VND" || p.PaymentMethod!="PAYOS" || p.Amount<=0 || p.Amount>int.MaxValue || p.Amount!=decimal.Truncate(p.Amount)) return BadRequest("Chỉ hỗ trợ giao dịch PAYOS bằng VND chưa hoàn tiền.");
        var verified=await payments.RetrievePayOsInformationAsync(UserId,p.PaymentId);
        if(!verified.Success || verified.Data is not { } v || !string.Equals(v.Status,"PAID",StringComparison.OrdinalIgnoreCase) || v.AmountPaid!=p.Amount || v.AmountRemaining!=0 || v.Amount!=p.Amount || v.OrderCode.ToString()!=p.MerchantTxnRef) return BadRequest("payOS chưa xác nhận nhận đủ tiền. Không thể hoàn tiền.");
        if(decision.Reason is not ("DUPLICATE" or "ACCESS_FAILURE" or "POLICY" or "WRONG_COURSE" or "UNUSED") || string.IsNullOrWhiteSpace(decision.Note) || decision.Note.Length>900) return BadRequest("Chọn lý do và ghi rõ căn cứ hoàn tiền.");
        if(t.Status is "RESOLVED" or "CLOSED") return BadRequest("Yêu cầu đã đóng.");
        var items=await db.PaymentItems.AsNoTracking().Where(i=>i.PaymentId==p.PaymentId).Select(i=>new {i.CourseId,i.EnrollmentId}).ToListAsync();
        if(items.Count==0) return BadRequest("Giao dịch không có khóa học.");
        if(RequiresUnused(decision.Reason+":") && !await IsUnused(db,p.PaymentId)) return BadRequest("Giao dịch có khóa học đã sử dụng; không đủ điều kiện hoàn toàn bộ.");
        if(decision.Reason=="DUPLICATE") {
            foreach(var item in items) if(!await db.PaymentItems.AnyAsync(i=>i.CourseId==item.CourseId && i.PaymentId!=p.PaymentId && i.Payment.LearnerId==p.LearnerId && i.Payment.Status=="SUCCESS" && i.Enrollment.Status=="ACTIVE" && (i.Enrollment.ExpiresAt==null || i.Enrollment.ExpiresAt>DateTime.UtcNow))) return BadRequest("Không đủ căn cứ hoàn toàn bộ giao dịch trùng.");
        }
        if(decision.Reason=="ACCESS_FAILURE") {
            try { var sync = await recovery.SyncMyPaymentAsync(p.LearnerId,p.PaymentId); if (!sync.Success) return BadRequest("Chưa xác minh được kết quả khôi phục."); } catch { return BadRequest("Khôi phục gặp lỗi; cần kiểm tra kỹ thuật trước khi xét hoàn tiền theo chính sách."); }
            var ids=items.Select(i=>i.EnrollmentId).ToArray();
            if(await db.Enrollments.CountAsync(e=>ids.Contains(e.EnrollmentId) && e.Status=="ACTIVE" && (e.ExpiresAt==null || e.ExpiresAt>DateTime.UtcNow)) == ids.Distinct().Count()) return BadRequest("Đã có quyền học; không hoàn tiền vì lỗi cấp quyền.");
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
        if(!processor.Enabled || !processor.DispatchEnabled) return BadRequest("Kênh chi hoặc chế độ gửi lệnh chưa bật.");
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
        if(!RequiresUnused(reason) && !reason.StartsWith("ACCESS_FAILURE:") && !reason.StartsWith("DUPLICATE:")) return BadRequest("Căn cứ hoàn tiền không hợp lệ.");
        if(RequiresUnused(reason) && !await IsUnused(db,p.PaymentId)) return BadRequest("Học viên đã sử dụng khóa học; không thể duyệt hoàn tiền.");
        if(r.Reason.StartsWith("ACCESS_FAILURE:")) {
            var sync=await recovery.SyncMyPaymentAsync(p.LearnerId,p.PaymentId);
            if (!sync.Success) return BadRequest("Chưa xác minh được kết quả khôi phục.");
            if(!await db.PaymentItems.AnyAsync(i=>i.PaymentId==p.PaymentId && (i.Enrollment.Status!="ACTIVE" || (i.Enrollment.ExpiresAt!=null && i.Enrollment.ExpiresAt<=DateTime.UtcNow)))) return BadRequest("Quyền học đã được khôi phục; không hoàn tiền vì lỗi cấp quyền.");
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
        if(!processor.Enabled || !processor.DispatchEnabled) return BadRequest("Kênh chi hoặc chế độ gửi lệnh chưa bật.");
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
    // Use the official payOS 2.1.0 payout signing implementation.
    async Task<string> Sign(JsonElement data) {
        if (data.ValueKind != JsonValueKind.Object)
            throw new InvalidOperationException("Invalid payout signature payload");
        var sdk = new PayOS.PayOSClient(
            config["PayOsPayout:ClientId"]!,
            config["PayOsPayout:ApiKey"]!,
            config["PayOsPayout:ChecksumKey"]!);
        var payload = JsonSerializer.Deserialize<Dictionary<string, object?>>(data.GetRawText())
            ?? throw new InvalidOperationException("Invalid payout signature payload");
        return sdk.Crypto.CreateSignature(config["PayOsPayout:ChecksumKey"]!, payload, new PayOS.Crypto.CryptoSignatureOptions());
    }
    // Explicit dispatch switch: existing pending orders must be reviewed before enabling.
    public bool DispatchEnabled => false; // Read-only diagnostic build; do not dispatch real money.
    // Read-only reconciliation through the official SDK. Never infer that a
    // missing result authorizes another transfer.
    async Task<JsonElement> LookupThroughSdk(string reference) {
        using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(60));
        var sdk = new PayOS.PayOSClient(new PayOS.PayOSOptions {
            ClientId = config["PayOsPayout:ClientId"]!,
            ApiKey = config["PayOsPayout:ApiKey"]!,
            ChecksumKey = config["PayOsPayout:ChecksumKey"]!,
            TimeoutMs = 20000,
            MaxRetries = 0
        });
        var page = await sdk.Payouts.ListAsync(
            new PayOS.Models.V1.Payouts.GetPayoutListParam { Limit = 20, Offset = 0 },
            new PayOS.Models.RequestOptions());
        var matches = new List<JsonElement>();
        var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };
        var scanned = 0;
        await foreach (var payout in page.WithCancellation(timeout.Token)) {
            if (++scanned > 1000)
                throw new InvalidOperationException("Payout scan limit reached; manual reconciliation required");
            var item = JsonSerializer.SerializeToElement(payout, options);
            if (item.GetProperty("referenceId").GetString() == reference)
                matches.Add(item);
        }
        logger.LogInformation("Payout SDK lookup completed, Reference={Reference}, Matches={Count}, Scanned={Scanned}", reference, matches.Count, scanned);
        return JsonSerializer.SerializeToElement(new { payouts = matches });
    }
    async Task<JsonElement> Call(string path, object? body, string reference) {
        using var client=clients.CreateClient(); client.Timeout=TimeSpan.FromSeconds(20);
        using var req=new HttpRequestMessage(body==null?HttpMethod.Get:HttpMethod.Post,"https://api-merchant.payos.vn/v1/"+(path=="/balance"?"payouts-account/balance":"payouts"+path));
        req.Headers.Add("x-client-id",config["PayOsPayout:ClientId"]); req.Headers.Add("x-api-key",config["PayOsPayout:ApiKey"]);
        if(body!=null) {var json=JsonSerializer.SerializeToElement(body); req.Content=JsonContent.Create(json); req.Headers.Add("x-idempotency-key",reference); req.Headers.Add("x-signature",await Sign(json));}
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
        var signature=root.TryGetProperty("signature",out var sig) && sig.ValueKind==JsonValueKind.String ? sig.GetString() : null;
        if(string.IsNullOrWhiteSpace(signature) && resp.Headers.TryGetValues("x-signature",out var signatures)) signature=signatures.SingleOrDefault();
        if (string.IsNullOrWhiteSpace(signature))
            throw new InvalidOperationException("Payout response signature missing");
        if (signature.Trim().Length != 64 || !signature.Trim().All(Uri.IsHexDigit) ||
            !System.Security.Cryptography.CryptographicOperations.FixedTimeEquals(Convert.FromHexString(await Sign(data)), Convert.FromHexString(signature.Trim())))
            throw new InvalidOperationException("Payout response signature invalid");
        logger.LogInformation("Payout signature verified, Reference={Reference}", reference);
        return data.Clone();
    }
    public Task<bool> RequeueMissing(RefundRow r) {
        // A missing historical payout does not prove that it was never sent.
        logger.LogWarning("Automatic requeue disabled pending payout reconciliation, Reference={Reference}", r.Reference);
        return Task.FromResult(false);
    }
    public Task<int> MarkReview(long id) => db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='REQUIRES_REVIEW', checked_at=now() WHERE \"TicketId\"={id} AND \"Status\" IN ('QUEUED','PROCESSING')");
    public async Task Process(RefundRow r) {
        if(!Enabled) return;
        await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET checked_at=now() WHERE \"TicketId\"={r.TicketId}");
        JsonElement data;
        if(r.Status=="QUEUED") {
            if(!DispatchEnabled) { await MarkReview(r.TicketId); return; }
            if(!await db.Payments.AnyAsync(p=>p.PaymentId==r.PaymentId && p.Status=="SUCCESS" && p.Amount==r.Amount)) { await MarkReview(r.TicketId); return; }
            if(RefundController.RequiresUnused(r.Reason) && !await RefundController.IsUnused(db,r.PaymentId)) {
                await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='REQUIRES_REVIEW' WHERE \"TicketId\"={r.TicketId} AND \"Status\"='QUEUED'");
                return;
            }
            var balance=await Call("/balance",null,r.Reference);
            if(!decimal.TryParse(balance.GetProperty("balance").ToString(),System.Globalization.NumberStyles.Number,System.Globalization.CultureInfo.InvariantCulture,out var available) || available<r.Amount) {
                logger.LogWarning("Payout insufficient balance, PaymentId={PaymentId}",r.PaymentId);
                await MarkReview(r.TicketId);
                return;
            }
            // Persist intent before dispatch; only one worker can ever submit this reference.
            if(await db.Database.ExecuteSqlInterpolatedAsync($"UPDATE refund_orders SET \"Status\"='PROCESSING' WHERE \"TicketId\"={r.TicketId} AND \"Status\"='QUEUED'")!=1) return;
            try { data=await Call("",new {referenceId=r.Reference,amount=r.Amount,description="HOAN TIEN "+r.PaymentId,toBin=r.Bin,toAccountNumber=r.Account},r.Reference); }
            catch { await MarkReview(r.TicketId); throw; }
        } else {
            var list=await LookupThroughSdk(r.Reference);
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
        if (!config.GetValue<bool>("PayOsPayout:SdkReconciliationValidated")) {
            logger.LogWarning("SDK reported success; finalization blocked until SDK signature verification is validated, Reference={Reference}", r.Reference);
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
