using MC_BE.Shared.Services;
using MC_BE.Shared.Settings;
using Microsoft.Extensions.Options;

namespace MC_BE.Tests.Features.Payment;
public class PayOsServiceTests
{
    private static PayOsSettings Settings()=>new(){ClientId="test-client",ApiKey="test-api",ChecksumKey="test-checksum",ReturnUrl="https://example.test/return",CancelUrl="https://example.test/cancel"};
    [Theory][InlineData("ClientId")][InlineData("ApiKey")][InlineData("ChecksumKey")][InlineData("ReturnUrl")][InlineData("CancelUrl")]
    public void MissingSetting_Throws(string name) { var s=Settings(); typeof(PayOsSettings).GetProperty(name)!.SetValue(s," "); Assert.Contains(name,Assert.Throws<InvalidOperationException>(()=>new PayOsService(Options.Create(s))).Message); }
    [Theory][InlineData("bad",100)][InlineData("123",0)][InlineData("123",-1)][InlineData("123",1.5)][InlineData("123",2147483648d)]
    public async Task InvalidPayment_ThrowsBeforeNetwork(string code,double amount) { var s=new PayOsService(Options.Create(Settings())); await Assert.ThrowsAsync<InvalidOperationException>(()=>s.CreatePaymentLinkAsync(new MC_BE.Core.Entities.Payment{MerchantTxnRef=code,Amount=(decimal)amount})); }
    [Fact] public async Task NullWebhook_Throws() { var s=new PayOsService(Options.Create(Settings())); await Assert.ThrowsAsync<ArgumentNullException>(()=>s.VerifyWebhookAsync(null!)); }
    [Fact] public async Task MissingWebhookUrl_Throws() { var s=new PayOsService(Options.Create(Settings())); await Assert.ThrowsAsync<InvalidOperationException>(()=>s.ConfirmWebhookAsync()); }
}
