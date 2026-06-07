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
[Route("api/jobs")]
[Authorize]
public class JobPostingController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly OllamaService _ollama;

    public JobPostingController(AppDbContext db, OllamaService ollama)
    {
        _db = db;
        _ollama = ollama;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status)
    {
        var query = _db.JobPostings.AsQueryable();
        if (!string.IsNullOrEmpty(status))
            query = query.Where(j => j.Status == status);

        var jobs = await query.OrderByDescending(j => j.CreatedAt).ToListAsync();
        var result = new List<object>();
        foreach (var j in jobs)
        {
            var creator = await _db.Users.FindAsync(j.CreatedBy);
            result.Add(new
            {
                j.Id, j.Title, j.Department, j.Description, j.RequiredSkills,
                j.RequiredExperience, j.Location, j.EmploymentType, j.SalaryMin,
                j.SalaryMax, j.Status, j.CreatedAt, j.ClosedAt, j.ApplicationsCount,
                createdByName = creator?.Name ?? ""
            });
        }
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var job = await _db.JobPostings.FindAsync(id);
        if (job == null) return NotFound();
        return Ok(job);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Recruiter,Manager")]
    public async Task<IActionResult> Create([FromBody] CreateJobPostingRequest req)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var job = new JobPosting
        {
            Title = req.Title,
            Department = req.Department,
            Description = req.Description,
            RequiredSkills = req.RequiredSkills,
            RequiredExperience = req.RequiredExperience,
            Location = req.Location,
            EmploymentType = req.EmploymentType,
            SalaryMin = req.SalaryMin,
            SalaryMax = req.SalaryMax,
            CreatedBy = Guid.Parse(userId!)
        };
        _db.JobPostings.Add(job);
        await _db.SaveChangesAsync();
        return Ok(job);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Recruiter,Manager")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateJobPostingRequest req)
    {
        var job = await _db.JobPostings.FindAsync(id);
        if (job == null) return NotFound();

        if (req.Title != null) job.Title = req.Title;
        if (req.Description != null) job.Description = req.Description;
        if (req.RequiredSkills != null) job.RequiredSkills = req.RequiredSkills;
        if (req.RequiredExperience.HasValue) job.RequiredExperience = req.RequiredExperience.Value;
        if (req.Location != null) job.Location = req.Location;
        if (req.EmploymentType != null) job.EmploymentType = req.EmploymentType;
        if (req.SalaryMin.HasValue) job.SalaryMin = req.SalaryMin;
        if (req.SalaryMax.HasValue) job.SalaryMax = req.SalaryMax;
        if (req.Status != null)
        {
            job.Status = req.Status;
            if (req.Status == "Closed") job.ClosedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return Ok(job);
    }

    [HttpGet("{id}/applicants")]
    [Authorize(Roles = "Admin,Recruiter,Manager")]
    public async Task<IActionResult> GetApplicants(Guid id)
    {
        var job = await _db.JobPostings.FindAsync(id);
        if (job == null) return NotFound();

        var resumes = await _db.Resumes.ToListAsync();
        var requiredSkills = job.RequiredSkills.Split(',', StringSplitOptions.RemoveEmptyEntries)
            .Select(s => s.Trim().ToLower()).ToList();

        var scoredResumes = resumes.Select(r =>
        {
            ResumeExtraction? extraction = null;
            try { extraction = JsonSerializer.Deserialize<ResumeExtraction>(r.ExtractedJson); } catch { }

            int score = 0;
            if (extraction != null)
            {
                var resumeSkills = extraction.skills.Select(s => s.ToLower()).ToList();
                var matched = requiredSkills.Count(rs => resumeSkills.Any(s => s.Contains(rs) || rs.Contains(s)));
                score += requiredSkills.Count > 0 ? (int)((double)matched / requiredSkills.Count * 60) : 0;

                if (extraction.years_experience >= job.RequiredExperience) score += 25;
                else score += (int)((double)extraction.years_experience / Math.Max(job.RequiredExperience, 1) * 25);

                score -= Math.Min(extraction.red_flags.Count * 5, 15);
                score = Math.Max(0, score);

                if (!string.IsNullOrEmpty(extraction.education)) score += 15;
            }

            return new
            {
                id = r.Id,
                aiScore = Math.Min(score, 100),
                createdAt = r.CreatedAt,
                name = extraction?.name ?? "Unknown",
                email = extraction?.email ?? "",
                phone = extraction?.phone ?? "",
                skills = extraction?.skills ?? new List<string>(),
                years_experience = extraction?.years_experience ?? 0,
                education = extraction?.education ?? "",
                red_flags = extraction?.red_flags ?? new List<string>(),
                summary = extraction?.summary ?? "",
                matchedSkills = requiredSkills.Where(rs =>
                    (extraction?.skills ?? new List<string>()).Any(s =>
                        s.ToLower().Contains(rs) || rs.Contains(s.ToLower()))).ToList()
            };
        })
        .OrderByDescending(r => r.aiScore)
        .ToList();

        job.ApplicationsCount = scoredResumes.Count;
        await _db.SaveChangesAsync();

        return Ok(scoredResumes);
    }
}