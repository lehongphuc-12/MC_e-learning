using System.Security.Claims;
using MC_BE.Features.Chat.Hubs;
using Microsoft.AspNetCore.Connections;
using Microsoft.AspNetCore.Connections.Features;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging.Abstractions;
namespace MC_BE.Tests.Features.Chat;
public class CustomUserIdProviderTests
{
    private sealed class UserFeature : IConnectionUserFeature { public ClaimsPrincipal? User { get; set; } }
    [Theory][InlineData("42","42")][InlineData("abc","abc")][InlineData(null,null)]
    public void ReadsNameIdentifier(string? claim,string? expected)
    {
        var identity=new ClaimsIdentity();
        if(claim!=null) identity.AddClaim(new Claim(ClaimTypes.NameIdentifier,claim));
        var connection=new DefaultConnectionContext();
        connection.Features.Set<IConnectionUserFeature>(new UserFeature{User=new ClaimsPrincipal(identity)});
        var hub=new HubConnectionContext(connection,new HubConnectionContextOptions(),NullLoggerFactory.Instance);
        Assert.Equal(expected,new CustomUserIdProvider().GetUserId(hub));
    }
}
