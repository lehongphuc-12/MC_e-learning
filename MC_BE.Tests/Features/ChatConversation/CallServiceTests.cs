using MC_BE.Features.Chat.Services;
using MC_BE.Core.Enums.Chat;
using Microsoft.EntityFrameworkCore;
using MC_BE.Tests.Features.Chat.ChatServiceTests;
namespace MC_BE.Tests.Features.Chat;
public class CallServiceTests : ChatFixture
{
    private CallService Calls => new(_db);
    private async Task<int> Conversation() => (await _service.CreateOrGetConversationAsync(1,2)).ConversationId;
    private async Task<long> Start() => (await Calls.StartCallAsync(1,await Conversation(),"VOICE")).CallId;
    [Theory][InlineData("VOICE")][InlineData("VIDEO")] public async Task Start_Valid(string type) { var call=await Calls.StartCallAsync(1,await Conversation(),type); Assert.Equal(type,call.CallType); Assert.Equal("RINGING",call.Status); Assert.Equal(2,call.ReceiverId); }
    [Fact] public async Task Start_InvalidType() { var id=await Conversation(); await Assert.ThrowsAsync<ArgumentException>(()=>Calls.StartCallAsync(1,id,"invalid")); }
    [Fact] public async Task Start_Outsider() { var id=await Conversation(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>Calls.StartCallAsync(3,id,"VOICE")); }
    [Fact] public async Task Start_MissingConversation() => await Assert.ThrowsAsync<KeyNotFoundException>(()=>Calls.StartCallAsync(1,999,"VOICE"));
    [Fact] public async Task Start_Busy() { await Start(); var id=await Conversation(); await Assert.ThrowsAsync<InvalidOperationException>(()=>Calls.StartCallAsync(2,id,"VIDEO")); }
    [Fact] public async Task Accept_Receiver() { var id=await Start(); var call=await Calls.AcceptCallAsync(2,id); Assert.Equal("ACCEPTED",call.Status); Assert.NotNull(call.AnsweredAt); }
    [Fact] public async Task Accept_CallerForbidden() { var id=await Start(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>Calls.AcceptCallAsync(1,id)); }
    [Fact] public async Task Accept_Expired() { var id=await Start(); var row=await _db.ChatCalls.SingleAsync(); row.StartedAt=DateTime.UtcNow.AddMinutes(-2); await _db.SaveChangesAsync(); await Assert.ThrowsAsync<InvalidOperationException>(()=>Calls.AcceptCallAsync(2,id)); Assert.Equal(CallStatus.MISSED,row.Status); }
    [Fact] public async Task Start_ExpiresStaleCall() { await Start(); var row=await _db.ChatCalls.SingleAsync(); row.StartedAt=DateTime.UtcNow.AddMinutes(-2); await _db.SaveChangesAsync(); var next=await Start(); Assert.NotEqual(row.CallId,next); Assert.Equal(CallStatus.MISSED,row.Status); }
    [Fact] public async Task Reject_Receiver() { var id=await Start(); Assert.Equal("REJECTED",(await Calls.RejectCallAsync(2,id)).Status); }
    [Fact] public async Task Reject_CallerForbidden() { var id=await Start(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>Calls.RejectCallAsync(1,id)); }
    [Theory][InlineData(1,"CANCELLED")][InlineData(2,"REJECTED")] public async Task End_Ringing(int user,string status) { var id=await Start(); Assert.Equal(status,(await Calls.EndCallAsync(user,id)).Status); }
    [Fact] public async Task End_Accepted() { var id=await Start(); await Calls.AcceptCallAsync(2,id); var call=await Calls.EndCallAsync(1,id); Assert.Equal("ENDED",call.Status); Assert.NotNull(call.EndedAt); Assert.True(call.DurationSeconds>=0); }
    [Fact] public async Task Active_Outsider() { var id=await Start(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>Calls.GetActiveCallAsync(3,id)); }
    [Fact] public async Task Active_Ended() { var id=await Start(); await Calls.EndCallAsync(1,id); await Assert.ThrowsAsync<InvalidOperationException>(()=>Calls.GetActiveCallAsync(1,id)); }
    [Fact] public async Task Active_Participant() { var id=await Start(); Assert.Equal(id,(await Calls.GetActiveCallAsync(2,id)).CallId); }
}
