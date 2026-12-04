using CloudinaryDotNet.Actions;
using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using Moq;
namespace MC_BE.Tests.Features.Chat.ChatServiceTests;
public class AttachmentTests : ChatFixture
{
    private static readonly Uri Url = new("https://example.com/upload");
    private async Task<int> Conversation() => (await _service.CreateOrGetConversationAsync(1,2)).ConversationId;
    private static IFormFile File(string name,string mime,long size=1) { var f=new Mock<IFormFile>(); f.SetupGet(x=>x.FileName).Returns(name); f.SetupGet(x=>x.ContentType).Returns(mime); f.SetupGet(x=>x.Length).Returns(size); return f.Object; }
    [Fact] public async Task Image_Success() { var id=await Conversation(); var f=File("a.png","image/png"); Cloud.Setup(x=>x.UploadImageAsync(f,"mc_elearning/chat/images")).ReturnsAsync(new ImageUploadResult{SecureUrl=Url}); var result=await _service.SendFileAsync(1,id,f,null); Assert.Equal("IMAGE",result.MessageType); Assert.Equal(Url.ToString(),Assert.Single(result.Attachments).FileUrl); Assert.Single(await _db.MessageAttachments.ToListAsync()); }
    [Theory][InlineData("a.pdf","application/pdf")][InlineData("a.mp4","video/mp4")] public async Task Raw_Success(string name,string mime) { var id=await Conversation(); var f=File(name,mime); Cloud.Setup(x=>x.UploadRawFileAsync(f,"mc_elearning/chat/files")).ReturnsAsync(new RawUploadResult{SecureUrl=Url}); var result=await _service.SendFileAsync(1,id,f,null); Assert.Equal("FILE",result.MessageType); var a=Assert.Single(result.Attachments); Assert.Equal(name,a.FileName); Assert.Equal(mime,a.MimeType); }
    [Theory][InlineData(1)][InlineData(600)] public async Task Voice_Success(int duration) { var id=await Conversation(); var f=File("a.webm","audio/webm"); Cloud.Setup(x=>x.UploadVideoAsync(f,"mc_elearning/chat/voices")).ReturnsAsync(new VideoUploadResult{SecureUrl=Url}); var result=await _service.SendVoiceAsync(1,id,f,duration,null); Assert.Equal("VOICE",result.MessageType); Assert.Equal(duration,Assert.Single(result.Attachments).DurationSeconds); }
    [Theory][InlineData("a.png","text/plain",1L)][InlineData("a.png","image/png",10485761L)][InlineData("a.pdf","application/pdf",26214401L)][InlineData("a.pdf","application/pdf",0L)] public async Task File_Invalid(string name,string mime,long size) { var id=await Conversation(); await Assert.ThrowsAsync<ArgumentException>(()=>_service.SendFileAsync(1,id,File(name,mime,size),null)); Assert.Empty(await _db.ChatMessages.ToListAsync()); Cloud.VerifyNoOtherCalls(); }
    [Theory][InlineData("a.exe","audio/webm",1L)][InlineData("a.webm","video/webm",1L)][InlineData("a.webm","audio/webm",20971521L)] public async Task Voice_Invalid(string name,string mime,long size) { var id=await Conversation(); await Assert.ThrowsAsync<ArgumentException>(()=>_service.SendVoiceAsync(1,id,File(name,mime,size),10,null)); Cloud.VerifyNoOtherCalls(); }
    [Fact] public async Task Image_MissingUrl() { var id=await Conversation(); var f=File("a.png","image/png"); Cloud.Setup(x=>x.UploadImageAsync(f,"mc_elearning/chat/images")).ReturnsAsync(new ImageUploadResult()); await Assert.ThrowsAsync<InvalidOperationException>(()=>_service.SendFileAsync(1,id,f,null)); Assert.Empty(await _db.ChatMessages.ToListAsync()); }
    [Fact] public async Task File_Outsider() { var id=await Conversation(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>_service.SendFileAsync(3,id,File("a.pdf","application/pdf"),null)); Cloud.VerifyNoOtherCalls(); }
}
