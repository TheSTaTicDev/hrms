using AIRecruiter.API.Data;
using AIRecruiter.API.DTOs;
using AIRecruiter.API.Models;
using AIRecruiter.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Text.Json;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/resumes")]
public class ResumeController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly OllamaService _ollama;

    public ResumeController(AppDbContext db, OllamaService ollama)
    {
        _db = db;
        _ollama = ollama;
    }

    [HttpPost("upload")]
    [Authorize(Roles = "Recruiter,Admin")]
    public async Task<IActionResult> Upload(IFormFile file)
    {
        if (file == null || file.Length == 0)
            return BadRequest(new { message = "No file provided" });

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        var allowedExtensions = new[] { ".txt", ".text" };
        if (!allowedExtensions.Contains(ext))
        {
            return BadRequest(new
            {
                message = $"Unsupported file type '{ext}'. Please upload a plain-text (.txt) resume. " +
                          "PDF and DOCX parsing requires additional setup — convert your resume to .txt first."
            });
        }

        var headerBytes = new byte[4];
        using (var peek = file.OpenReadStream())
        {
            await peek.ReadAsync(headerBytes, 0, 4);
        }

        if ((headerBytes[0] == 0x25 && headerBytes[1] == 0x50) ||
            (headerBytes[0] == 0x50 && headerBytes[1] == 0x4B))
        {
            return BadRequest(new
            {
                message = "The uploaded file appears to be a binary document (PDF/DOCX). " +
                          "Please convert it to plain text (.txt) and re-upload."
            });
        }

        string rawText;
        using (var reader = new StreamReader(file.OpenReadStream()))
        {
            rawText = await reader.ReadToEndAsync();
        }

        if (string.IsNullOrWhiteSpace(rawText))
            return BadRequest(new { message = "The uploaded file is empty." });

        var uploaderId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (uploaderId == null) return Unauthorized();

        var extraction = await _ollama.ExtractResumeAsync(rawText);
        var extractionJson = JsonSerializer.Serialize(extraction);

        var resume = new Resume
        {
            UploadedBy = Guid.Parse(uploaderId),
            RawText = rawText,
            ExtractedJson = extractionJson
        };

        _db.Resumes.Add(resume);
        await _db.SaveChangesAsync();

        return Ok(new
        {
            id = resume.Id,
            uploadedBy = resume.UploadedBy,
            createdAt = resume.CreatedAt,
            extraction = extraction
        });
    }

    [HttpGet]
    [Authorize]
    public async Task<IActionResult> GetAll()
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        List<Resume> resumes;
        if (role == "Admin")
        {
            resumes = await _db.Resumes.ToListAsync();
        }
        else
        {
            resumes = await _db.Resumes
                .Where(r => r.UploadedBy == Guid.Parse(userId!))
                .ToListAsync();
        }

        var result = resumes.Select(r =>
        {
            ResumeExtraction? extraction = null;
            try
            {
                extraction = JsonSerializer.Deserialize<ResumeExtraction>(r.ExtractedJson);
            }
            catch { }

            return new
            {
                id = r.Id,
                uploadedBy = r.UploadedBy,
                createdAt = r.CreatedAt,
                extraction = extraction ?? new ResumeExtraction()
            };
        });

        return Ok(result);
    }
}