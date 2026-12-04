using System.Security.Claims;
using System.Text.Json;
using MC_BE.Features.Chat.Controllers;
using MC_BE.Features.Chat.DTOs;
using MC_BE.Features.Chat.Hubs;
using MC_BE.Features.Chat.Services.Interfaces;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.Extensions.Configuration;
using Moq;
namespace MC_BE.Tests.Features.Chat;
public class ControllerTests
{
    private readonly Mock<IChatService> service=new();
    private readonly Mock<IClientProxy> proxy=new();
    private readonly ChatController controller;
    public ControllerTests() { var hub=new Mock<IHubContext<ChatHub>>(); var clients=new Mock<IHubClients>(); clients.Setup(x=>x.Group(It.IsAny<string>())).Returns(proxy.Object); hub.SetupGet(x=>x.Clients).Returns(clients.Object); proxy.Setup(x=>x.SendCoreAsync(It.IsAny<string>(),It.IsAny<object[]>(),It.IsAny<CancellationToken>())).Returns(Task.CompletedTask); controller=new(service.Object,hub.Object){ControllerContext=new ControllerContext{HttpContext=new DefaultHttpContext{User=new ClaimsPrincipal(new ClaimsIdentity(new[]{new Claim(ClaimTypes.NameIdentifier,"1")}))}}}; }
    private static void Ok<T>(ActionResult<T> result,T expected) => Assert.Same(expected,Assert.IsType<OkObjectResult>(result.Result).Value);
    private void Event(string name) => proxy.Verify(x=>x.SendCoreAsync(name,It.IsAny<object[]>(),It.IsAny<CancellationToken>()),Times.Once);
    [Fact] public async Task Create() { var dto=new ConversationDto(); service.Setup(x=>x.CreateOrGetConversationAsync(1,2)).ReturnsAsync(dto); Ok(await controller.CreateConversation(new(){OtherUserId=2}),dto); }
    [Fact] public async Task List() { var dto=new List<ConversationDto>(); service.Setup(x=>x.GetConversationsAsync(1)).ReturnsAsync(dto); Ok(await controller.GetConversations(),dto); }
    [Fact] public async Task Search() { var dto=new List<ChatUserDto>(); service.Setup(x=>x.SearchUsersAsync(1,"abc")).ReturnsAsync(dto); Ok(await controller.SearchUsers("abc"),dto); }
    [Fact] public async Task Profile() { var dto=new ChatUserProfileDto(); service.Setup(x=>x.GetUserProfileAsync(1,7)).ReturnsAsync(dto); Ok(await controller.GetUserProfile(7),dto); }
    [Fact] public async Task History() { var dto=new ChatPagedResult<ChatMessageDto>(); service.Setup(x=>x.GetMessagesAsync(1,7,2,10)).ReturnsAsync(dto); Ok(await controller.GetMessages(7,2,10),dto); }
    [Fact] public async Task Stickers() { var dto=new List<StickerPackDto>(); service.Setup(x=>x.GetStickerPacksAsync()).ReturnsAsync(dto); Ok(await controller.GetStickers(),dto); }
    [Fact] public async Task Read() { service.Setup(x=>x.MarkReadAsync(1,7,9)).Returns(Task.CompletedTask); Assert.IsType<NoContentResult>(await controller.MarkRead(7,9)); Event("MessagesRead"); }
    [Fact] public async Task Recall() { var dto=new ChatMessageDto{ConversationId=7}; service.Setup(x=>x.RecallMessageAsync(1,9)).ReturnsAsync(dto); Ok(await controller.Recall(9),dto); Event("MessageRecalled"); }
    [Fact] public async Task React() { var dto=new ChatMessageDto{ConversationId=7}; service.Setup(x=>x.ReactAsync(1,9,"👍")).ReturnsAsync(dto); Ok(await controller.React(9,new(){Reaction="👍"}),dto); Event("MessageReactionChanged"); }
    [Theory][InlineData("text")][InlineData("sticker")][InlineData("file")][InlineData("voice")][InlineData("forward")] public async Task Send_Broadcast(string kind) { var dto=new ChatMessageDto{ConversationId=7}; service.Setup(x=>x.GetOtherUserIdAsync(1,7)).ReturnsAsync(2); var file=Mock.Of<IFormFile>(); var text=new SendTextMessageRequest{ConversationId=7}; var sticker=new SendStickerRequest{ConversationId=7}; var forward=new ForwardMessageRequest(); service.Setup(x=>x.SendTextAsync(1,text)).ReturnsAsync(dto); service.Setup(x=>x.SendStickerAsync(1,sticker)).ReturnsAsync(dto); service.Setup(x=>x.SendFileAsync(1,7,file,null)).ReturnsAsync(dto); service.Setup(x=>x.SendVoiceAsync(1,7,file,5,null)).ReturnsAsync(dto); var list=new List<ChatMessageDto>{dto}; service.Setup(x=>x.ForwardMessageAsync(1,9,forward)).ReturnsAsync(list); switch(kind){case "text": Ok(await controller.SendText(text),dto);break;case "sticker":Ok(await controller.SendSticker(sticker),dto);break;case "file":Ok(await controller.SendFile(new(){ConversationId=7,File=file}),dto);break;case "voice":Ok(await controller.SendVoice(new(){ConversationId=7,Audio=file,DurationSeconds=5}),dto);break;default:Ok(await controller.ForwardMessage(9,forward),list);break;} Event("ReceiveMessage"); Event("ConversationUpdated"); }
    [Fact] public async Task InvalidIdentity() { controller.HttpContext.User=new ClaimsPrincipal(); await Assert.ThrowsAsync<UnauthorizedAccessException>(()=>controller.GetConversations()); }
    [Theory][InlineData(false)][InlineData(true)] public void IceServers(bool turn) { var values=new Dictionary<string,string?>(); if(turn){values["Turn:SharedSecret"]="test-secret";values["Turn:Urls"]="turn:example.com:3478";} var config=new ConfigurationBuilder().AddInMemoryCollection(values).Build(); var result=Assert.IsType<OkObjectResult>(new IceServersController(config).Get()); using var json=JsonDocument.Parse(JsonSerializer.Serialize(result.Value)); Assert.Equal(turn?2:1,json.RootElement.GetArrayLength()); if(turn){var entry=json.RootElement[1]; var username=entry.GetProperty("username").GetString()!; using var hmac=new System.Security.Cryptography.HMACSHA1(System.Text.Encoding.UTF8.GetBytes("test-secret")); Assert.Equal(Convert.ToBase64String(hmac.ComputeHash(System.Text.Encoding.UTF8.GetBytes(username))),entry.GetProperty("credential").GetString());} }
}
