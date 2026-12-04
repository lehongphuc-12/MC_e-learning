using MC_BE.Shared.Services;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
namespace MC_BE.Tests.Features.Payment;
public class PaymentReconciliationWorkerTests
{
    [Fact] public async Task AlreadyCancelled_DoesNotOpenScope()
    {
        var scopes=new Mock<IServiceScopeFactory>(MockBehavior.Strict);
        using var worker=new PaymentReconciliationWorker(scopes.Object,NullLogger<PaymentReconciliationWorker>.Instance);
        using var cancellation=new CancellationTokenSource(); cancellation.Cancel();
        await worker.StartAsync(cancellation.Token);
        await worker.StopAsync(CancellationToken.None);
        scopes.VerifyNoOtherCalls();
    }
}
