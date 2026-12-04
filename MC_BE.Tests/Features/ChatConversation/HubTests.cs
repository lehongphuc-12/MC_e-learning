using System.Security.Claims;
using MC_BE.Features.Chat.Hubs;
using MC_BE.Features.Chat.DTOs;
using MC_BE.Features.Chat.Services.Interfaces;
using MC_BE.Core.Entities.Chat;
using MC_BE.Tests.Features.Chat.ChatServiceTests;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;
namespace MC_BE.Tests.Features.Chat;
public class HubTests : ChatFixture
{
    private readonly Mock<IChatService> chat = new();
    private readonly Mock<ICallService> calls = new();
    private readonly Mock<IGroupManager> groups = new();
    private readonly Mock<IHubCallerClients> clients = new();
    private readonly Mock<ISingleClientProxy> proxy = new();
    private HubCallerContext Context(string id="1") { var c=new Mock<HubCallerContext>(); c.SetupGet(x=>x.User).Returns(new ClaimsPrincipal(new ClaimsIdentity(new[]{new Claim(ClaimTypes.NameIdentifier,id)}))); c.SetupGet(x=>x.ConnectionId).Returns("test-connection"); return c.Object; }
    public HubTests() { groups.Setup(x=>x.AddToGroupAsync(It.IsAny<string>(),It.IsAny<string>(),It.IsAny<CancellationToken>())).Returns(Task.CompletedTask); groups.Setup(x=>x.RemoveFromGroupAsync(It.IsAny<string>(),It.IsAny<string>(),It.IsAny<CancellationToken>())).Returns(Task.CompletedTask); proxy.Setup(x=>x.SendCoreAsync(It.IsAny<string>(),It.IsAny<object[]>(),It.IsAny<CancellationToken>())).Returns(Task.CompletedTask); clients.Setup(x=>x.User(It.IsAny<string>())).Returns(proxy.Object); clients.Setup(x=>x.OthersInGroup(It.IsAny<string>())).Returns(proxy.Object); clients.SetupGet(x=>x.Others).Returns(proxy.Object); }
    private ChatHub Chat(string id="1") => new(chat.Object,_db,NullLogger<ChatHub>.Instance){Context=Context(id),Groups=groups.Object,Clients=clients.Object};
    private CallHub Call(string id="1") => new(calls.Object){Context=Context(id),Clients=clients.Object};
    private void Event(string name) => proxy.Verify(x=>x.SendCoreAsync(name,It.IsAny<object[]>(),It.IsAny<CancellationToken>()),Times.Once);
    [Fact] public async Task Join_Member() { chat.Setup(x=>x.EnsureConversationMemberAsync(1,7)).Returns(Task.CompletedTask); await Chat().JoinConversation(7); groups.Verify(x=>x.AddToGroupAsync("test-connection","conversation:7",It.IsAny<CancellationToken>()),Times.Once); }
    [Fact] public async Task Join_Outsider() { chat.Setup(x=>x.EnsureConversationMemberAsync(1,7)).ThrowsAsync(new UnauthorizedAccessException()); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>Chat().JoinConversation(7)); groups.Verify(x=>x.AddToGroupAsync(It.IsAny<string>(),It.IsAny<string>(),It.IsAny<CancellationToken>()),Times.Never); }
    [Fact] public async Task Leave_Group() { await Chat().LeaveConversation(7); groups.Verify(x=>x.RemoveFromGroupAsync("test-connection","conversation:7",It.IsAny<CancellationToken>()),Times.Once); }
    [Fact] public async Task Typing_Broadcast() { chat.Setup(x=>x.EnsureConversationMemberAsync(1,7)).Returns(Task.CompletedTask); await Chat().Typing(7,true); Event("UserTyping"); }
    [Fact] public async Task Read_Broadcast() { chat.Setup(x=>x.MarkReadAsync(1,7,9)).Returns(Task.CompletedTask); await Chat().MarkRead(7,9); Event("MessagesRead"); }
    [Fact] public async Task Chat_InvalidIdentity() => await Assert.ThrowsAsync<HubException>(()=>Chat("bad").JoinConversation(7));
    [Fact] public async Task Presence_Connect() { var hub=Chat("123456"); try { await hub.OnConnectedAsync(); Assert.Contains(123456,await hub.GetOnlineUsers()); Event("UserOnline"); } finally { await hub.OnDisconnectedAsync(null); } Assert.DoesNotContain(123456,await hub.GetOnlineUsers()); }
    [Fact] public async Task Call_InvalidIdentity() => await Assert.ThrowsAsync<HubException>(()=>Call("bad").StartCall(7,"VOICE"));
    [Fact] public async Task Call_ServiceErrorBecomesHubException() { calls.Setup(x=>x.StartCallAsync(1,7,"VOICE")).ThrowsAsync(new InvalidOperationException("busy")); var ex=await Assert.ThrowsAsync<HubException>(()=>Call().StartCall(7,"VOICE")); Assert.Equal("busy",ex.Message); }
    [Theory][InlineData("answer", "sdp")][InlineData("offer", " ")] public async Task Offer_Invalid(string type,string sdp) => await Assert.ThrowsAsync<HubException>(()=>Call().SendOffer(9,new(){Type=type,Sdp=sdp}));
    [Fact] public async Task Answer_Invalid() => await Assert.ThrowsAsync<HubException>(()=>Call().SendAnswer(9,new(){Type="offer",Sdp="sdp"}));
    [Fact] public async Task Ice_Invalid() => await Assert.ThrowsAsync<HubException>(()=>Call().SendIceCandidate(9,new()));
    [Theory][InlineData("offer","ReceiveOffer")][InlineData("answer","ReceiveAnswer")][InlineData("ice","ReceiveIceCandidate")] public async Task Signal_RoutesToPeer(string kind,string evt) { calls.Setup(x=>x.GetActiveCallAsync(1,9)).ReturnsAsync(new ChatCall{CallerId=1,ReceiverId=2}); var hub=Call(); if(kind=="offer") await hub.SendOffer(9,new(){Type=kind,Sdp="sdp"}); else if(kind=="answer") await hub.SendAnswer(9,new(){Type=kind,Sdp="sdp"}); else await hub.SendIceCandidate(9,new(){Candidate="candidate"}); clients.Verify(x=>x.User("2"),Times.Once); Event(evt); }
    [Theory][InlineData("start","IncomingCall","CallStarted")][InlineData("accept","CallAccepted","CallAccepted")][InlineData("reject","CallRejected","CallRejected")][InlineData("end","CallEnded","CallEnded")]
    public async Task Call_LifecycleBroadcast(string action,string peerEvent,string callerEvent)
    {
        var dto=new CallDto{CallId=9,CallerId=1,ReceiverId=2};
        var caller=new Mock<ISingleClientProxy>();
        caller.Setup(x=>x.SendCoreAsync(It.IsAny<string>(),It.IsAny<object[]>(),It.IsAny<CancellationToken>())).Returns(Task.CompletedTask);
        clients.SetupGet(x=>x.Caller).Returns(caller.Object);
        calls.Setup(x=>x.StartCallAsync(1,7,"VOICE")).ReturnsAsync(dto);
        calls.Setup(x=>x.AcceptCallAsync(2,9)).ReturnsAsync(dto);
        calls.Setup(x=>x.RejectCallAsync(2,9)).ReturnsAsync(dto);
        calls.Setup(x=>x.EndCallAsync(1,9)).ReturnsAsync(dto);
        if(action=="start") await Call().StartCall(7,"VOICE");
        else if(action=="accept") await Call("2").AcceptCall(9);
        else if(action=="reject") await Call("2").RejectCall(9);
        else await Call().EndCall(9);
        Event(peerEvent);
        caller.Verify(x=>x.SendCoreAsync(callerEvent,It.IsAny<object[]>(),It.IsAny<CancellationToken>()),Times.Once);
    }
}
