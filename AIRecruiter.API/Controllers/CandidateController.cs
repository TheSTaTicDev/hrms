using AIRecruiter.API.Data;
using AIRecruiter.API.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text.Json;
using AIRecruiter.API.Services;
using System.Text.Json;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/candidate")]
public class CandidateController : ControllerBase
{
    private readonly AppDbContext _db;

    public CandidateController(AppDbContext db)
    {
        _db = db;
    }

    [HttpPut("profile")]
    [Authorize]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateProfileRequest req)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userId == null) return Unauthorized();

        var user = await _db.Users.FindAsync(Guid.Parse(userId));
        if (user == null) return NotFound(new { message = "User not found" });

        if (!string.IsNullOrWhiteSpace(req.Name))
            user.Name = req.Name.Trim();
        if (!string.IsNullOrWhiteSpace(req.Phone))
            user.Phone = req.Phone.Trim();
        if (!string.IsNullOrWhiteSpace(req.Email))
            user.Email = req.Email.Trim();

        await _db.SaveChangesAsync();

        return Ok(new { id = user.Id, name = user.Name, phone = user.Phone, email = user.Email });
    }

    [HttpGet("interviews")]
    [Authorize]
    public async Task<IActionResult> GetInterviews()
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userId == null) return Unauthorized();

        var query = _db.Interviews.AsQueryable();

        if (role == "Candidate")
        {
            query = query.Where(i => i.CandidateId == Guid.Parse(userId));
        }
        var interviews = await query.OrderByDescending(i => i.StartedAt).ToListAsync();

        var result = interviews.Select(i =>
        {
            List<object>? transcript = null;
            try
            {
                transcript = JsonSerializer.Deserialize<List<object>>(i.Transcript);
            }
            catch { }

            ResumeExtraction? extraction = null;
            if (!string.IsNullOrEmpty(i.ExtractedJson))
            {
                try { extraction = JsonSerializer.Deserialize<ResumeExtraction>(i.ExtractedJson); } catch { }
            }

            return new
            {
                id = i.Id,
                candidateId = i.CandidateId,
                candidateName = i.CandidateName,
                candidatePhone = i.CandidatePhone,
                candidateEmail = i.CandidateEmail,
                startedAt = i.StartedAt,
                endedAt = i.EndedAt,
                transcript = transcript ?? new List<object>(),
                extraction = extraction
            };
        });

        return Ok(result);
    }

    [HttpPost("interviews/{id}/analyze")]
    [Authorize(Roles = "Recruiter,Admin")]
    public async Task<IActionResult> AnalyzeInterview(Guid id, [FromServices] OllamaService ollama)
    {
        var interview = await _db.Interviews.FindAsync(id);
        if (interview == null) return NotFound();

        // Convert transcript to plain text for Ollama
        var transcriptObj = JsonSerializer.Deserialize<List<Dictionary<string, string>>>(interview.Transcript);
        var sb = new System.Text.StringBuilder();
        sb.AppendLine($"Candidate: {interview.CandidateName}");
        if (transcriptObj != null)
        {
            foreach (var msg in transcriptObj)
            {
                if (msg.TryGetValue("role", out var r) && msg.TryGetValue("content", out var c))
                {
                    sb.AppendLine($"{r.ToUpper()}: {c}");
                }
            }
        }

        var extraction = await ollama.ExtractResumeAsync(sb.ToString());
        interview.ExtractedJson = JsonSerializer.Serialize(extraction);
        await _db.SaveChangesAsync();

        return Ok(extraction);
    }
}