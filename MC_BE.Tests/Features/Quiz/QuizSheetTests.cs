using MC_BE.Core.Entities;
using MC_BE.Core.Enums;
using MC_BE.Features.Quizzes.DTOs;
using MC_BE.Features.Quizzes.Services;
using Xunit;
namespace MC_BE.Tests.Features.Quizzes;
using MC_BE.Features.Quizzes.Sync;
public class QuizSheetTests
{
    [Fact] public void NullRows()=>Assert.Empty(QuizSheetReader.ParseRows(null));
    [Fact] public void EmptyRows()=>Assert.Empty(QuizSheetReader.ParseRows(new List<IList<object>>()));
    [Fact] public void ParsesTrimmedHeadersAndCellsSkipsBlankRows()
    {
        var rows=QuizSheetReader.ParseRows(new List<IList<object>>{new object[]{" Title ","Points",""},new object[]{" Hello ",2,"ignored"},new object[]{" ",""},new object[]{"Next"}});
        Assert.Equal(2,rows.Count);Assert.Equal("Hello",rows[0]["title"]);Assert.Equal("2",rows[0]["Points"]);Assert.Equal("4",rows[1]["_row"]);Assert.Equal("",rows[1]["Points"]);
    }
    [Fact] public void ImportPreviewRequiresQuizAndNoErrors()
    {
        Assert.False(new QuizImportPreview(null,new(),0).CanImport);
        Assert.False(new QuizImportPreview(new CreateQuizRequest(),new(){new("Questions","2","Invalid")},1).CanImport);
        Assert.True(new QuizImportPreview(new CreateQuizRequest(),new(),1).CanImport);
    }
}
