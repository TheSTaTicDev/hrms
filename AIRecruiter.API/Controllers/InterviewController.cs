using AIRecruiter.API.DTOs;
using AIRecruiter.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/interviews")]
public class InterviewController : ControllerBase
{
    private readonly OllamaService _ollama;

    public InterviewController(OllamaService ollama)
    {
        _ollama = ollama;
    }

    [HttpPost("text-turn")]
    [Authorize]
    public async Task<IActionResult> TextTurn([FromBody] TextTurnRequest req)
    {
        var systemPrompt = $"""
You are a professional technical interviewer. Rules:
(1) Ask exactly ONE question per turn.
(2) Keep questions under 2 sentences.
(3) Do not write code.
(4) Do not repeat a question already asked.
(5) If 5 questions have been asked, say a polite goodbye and end the interview.
The candidate's summary: {req.ResumeSummary ?? "Not provided."}
""";

        var history = new List<object>
        {
            new { role = "user", content = req.Text }
        };

        var response = await _ollama.GenerateInterviewResponseAsync(systemPrompt, history);
        return Ok(new { response });
    }
}