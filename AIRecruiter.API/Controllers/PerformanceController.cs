using AIRecruiter.API.Data;
using AIRecruiter.API.DTOs;
using AIRecruiter.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/performance")]
[Authorize]
public class PerformanceController : ControllerBase
{
    private readonly AppDbContext _db;
    public PerformanceController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var query = _db.PerformanceReviews.AsQueryable();

        if (role == "Employee")
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == Guid.Parse(userId!));
            if (emp == null) return Ok(new List<object>());
            query = query.Where(r => r.EmployeeId == emp.Id);
        }

        var reviews = await query.OrderByDescending(r => r.CreatedAt).ToListAsync();
        var result = new List<object>();

        foreach (var r in reviews)
        {
            var emp = await _db.Employees.FindAsync(r.EmployeeId);
            var user = emp != null ? await _db.Users.FindAsync(emp.UserId) : null;
            var reviewer = await _db.Users.FindAsync(r.ReviewerId);
            result.Add(new
            {
                r.Id, r.ReviewPeriod, r.Rating, r.Comments, r.Goals,
                r.Strengths, r.Improvements, r.Status, r.CreatedAt, r.SubmittedAt,
                employeeName = user?.Name ?? "",
                employeeCode = emp?.EmployeeCode ?? "",
                reviewerName = reviewer?.Name ?? ""
            });
        }
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Manager,Recruiter")]
    public async Task<IActionResult> Create([FromBody] CreatePerformanceReviewRequest req)
    {
        var reviewerId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var emp = await _db.Employees.FindAsync(req.EmployeeId);
        if (emp == null) return NotFound(new { message = "Employee not found" });

        var review = new PerformanceReview
        {
            EmployeeId = req.EmployeeId,
            ReviewerId = Guid.Parse(reviewerId!),
            ReviewPeriod = req.ReviewPeriod,
            Rating = req.Rating,
            Comments = req.Comments,
            Goals = req.Goals,
            Strengths = req.Strengths,
            Improvements = req.Improvements
        };
        _db.PerformanceReviews.Add(review);
        await _db.SaveChangesAsync();
        return Ok(review);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Manager,Recruiter")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdatePerformanceReviewRequest req)
    {
        var review = await _db.PerformanceReviews.FindAsync(id);
        if (review == null) return NotFound();

        if (req.Rating.HasValue) review.Rating = req.Rating.Value;
        if (req.Comments != null) review.Comments = req.Comments;
        if (req.Goals != null) review.Goals = req.Goals;
        if (req.Strengths != null) review.Strengths = req.Strengths;
        if (req.Improvements != null) review.Improvements = req.Improvements;
        if (req.Status != null)
        {
            review.Status = req.Status;
            if (req.Status == "Submitted") review.SubmittedAt = DateTime.UtcNow;
        }

        await _db.SaveChangesAsync();
        return Ok(review);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var review = await _db.PerformanceReviews.FindAsync(id);
        if (review == null) return NotFound();
        _db.PerformanceReviews.Remove(review);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Deleted" });
    }
}