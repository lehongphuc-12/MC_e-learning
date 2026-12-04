using MC_BE.Features.Chat.DTOs;
using MC_BE.Core.Entities.Chat;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
namespace MC_BE.Tests.Features.Chat.ChatServiceTests;
public class ChatMessageTests : ChatFixture
{
    private async Task<int> Conversation() => (await _service.CreateOrGetConversationAsync(1,2)).ConversationId;
    private Task<ChatMessageDto> Send(int id, string text = "hello", long? reply = null) => _service.SendTextAsync(1,new() { ConversationId=id, Content=text, ReplyToMessageId=reply });
    [Fact] public async Task Text_TrimAndPersist() { var id=await Conversation(); var m=await Send(id," hello "); Assert.Equal("hello",m.Content); Assert.Equal("TEXT",m.MessageType); Assert.Equal(m.MessageId,(await _db.ChatMessages.SingleAsync()).MessageId); }
    [Theory][InlineData(0)][InlineData(5001)] public async Task Text_InvalidLength(int length) { await Assert.ThrowsAsync<ArgumentException>(()=>Send(1,new string('a',length))); }
    [Fact] public async Task Text_Outsider() { var id=await Conversation(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>_service.SendTextAsync(3,new(){ConversationId=id,Content="hi"})); }
    [Fact] public async Task Reply_Valid() { var id=await Conversation(); var first=await Send(id); var second=await Send(id,"reply",first.MessageId); Assert.Equal(first.MessageId,second.ReplyTo!.MessageId); }
    [Fact] public async Task Reply_Missing() { var id=await Conversation(); await Assert.ThrowsAsync<ArgumentException>(()=>Send(id,"reply",999)); }
    [Fact] public async Task History_Pagination() { var id=await Conversation(); await Send(id,"one"); var b=await Send(id,"two"); var c=await Send(id,"three"); var page=await _service.GetMessagesAsync(2,id,1,2); Assert.Equal(3,page.TotalItems); Assert.Equal(2,page.TotalPages); Assert.Equal(new[]{b.MessageId,c.MessageId},page.Items.Select(x=>x.MessageId)); }
    [Fact] public async Task History_Clamp() { var id=await Conversation(); var page=await _service.GetMessagesAsync(1,id,0,999); Assert.Equal(1,page.Page); Assert.Equal(100,page.PageSize); Assert.Empty(page.Items); }
    [Fact] public async Task History_Outsider() { var id=await Conversation(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>_service.GetMessagesAsync(3,id,1,30)); }
    [Fact] public async Task Recall_Owner() { var id=await Conversation(); var m=await Send(id); var result=await _service.RecallMessageAsync(1,m.MessageId); Assert.Equal("RECALLED",result.Status); }
    [Fact] public async Task Recall_OtherUser() { var id=await Conversation(); var m=await Send(id); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>_service.RecallMessageAsync(2,m.MessageId)); }
    [Fact] public async Task Reaction_AddChangeRemove() { var id=await Conversation(); var m=await Send(id); Assert.Equal("👍",Assert.Single((await _service.ReactAsync(2,m.MessageId,"👍")).Reactions).Reaction); Assert.Equal("😂",Assert.Single((await _service.ReactAsync(2,m.MessageId,"😂")).Reactions).Reaction); Assert.Empty((await _service.ReactAsync(2,m.MessageId,"😂")).Reactions); }
    [Fact] public async Task Reaction_Invalid() => await Assert.ThrowsAsync<ArgumentException>(()=>_service.ReactAsync(1,1,"invalid"));
    [Fact] public async Task Read_DoesNotMoveBackward() { var id=await Conversation(); var a=await Send(id); var b=await Send(id); await _service.MarkReadAsync(2,id,b.MessageId); await _service.MarkReadAsync(2,id,a.MessageId); Assert.Equal(b.MessageId,(await _db.ConversationReads.SingleAsync()).LastReadMessageId); }
    [Fact] public async Task Read_MissingMessage() { var id=await Conversation(); await Assert.ThrowsAsync<KeyNotFoundException>(()=>_service.MarkReadAsync(2,id,999)); }
    [Fact] public async Task Forward_Valid() { var id=await Conversation(); var m=await Send(id); var target=await _service.CreateOrGetConversationAsync(1,3); var copy=Assert.Single(await _service.ForwardMessageAsync(1,m.MessageId,new(){ConversationIds=new(){target.ConversationId}})); Assert.Equal(target.ConversationId,copy.ConversationId); Assert.Equal(m.Content,copy.Content); Assert.NotEqual(m.MessageId,copy.MessageId); }
    [Fact] public async Task Forward_Empty() => await Assert.ThrowsAsync<ArgumentException>(()=>_service.ForwardMessageAsync(1,1,new()));
    [Fact] public async Task Sticker_Missing() { var id=await Conversation(); await Assert.ThrowsAsync<KeyNotFoundException>(()=>_service.SendStickerAsync(1,new(){ConversationId=id,StickerId=999999})); }
    [Fact] public async Task Sticker_ActivePack() { var pack=new StickerPack{Name="Test",Stickers=new List<Sticker>{new(){Name="yes",ImageUrl="https://example.com/a.png"},new(){Name="no",IsActive=false}}}; _db.StickerPacks.Add(pack); await _db.SaveChangesAsync(); var dto=(await _service.GetStickerPacksAsync()).Single(x=>x.StickerPackId==pack.StickerPackId); var sticker=Assert.Single(dto.Stickers); var id=await Conversation(); Assert.Equal("STICKER",(await _service.SendStickerAsync(1,new(){ConversationId=id,StickerId=sticker.StickerId})).MessageType); }
    [Fact] public async Task Search_Blank() => Assert.Empty(await _service.SearchUsersAsync(1,"  "));
    [Fact] public async Task Profile_OtherUser() { var id=await Conversation(); Assert.Equal(2,(await _service.GetUserProfileAsync(1,id)).UserId); Assert.Equal(1,await _service.GetOtherUserIdAsync(2,id)); }
    [Theory][InlineData("bad.exe")][InlineData("noextension")] public async Task File_InvalidExtension(string name) { var id=await Conversation(); var file=new FormFile(new MemoryStream(new byte[]{1}),0,1,"file",name){Headers=new HeaderDictionary()}; await Assert.ThrowsAsync<ArgumentException>(()=>_service.SendFileAsync(1,id,file,null)); }
    [Theory][InlineData(0)][InlineData(601)] public async Task Voice_InvalidDuration(int duration) { var id=await Conversation(); var file=new FormFile(new MemoryStream(new byte[]{1}),0,1,"audio","a.webm"); await Assert.ThrowsAsync<ArgumentException>(()=>_service.SendVoiceAsync(1,id,file,duration,null)); }
}
