using AIRecruiter.API.Data;
using AIRecruiter.API.DTOs;
using AIRecruiter.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using AIRecruiter.API.Hubs;
using Microsoft.AspNetCore.SignalR;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/leave")]
[Authorize]
public class LeaveController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IHubContext<HrmsHub> _hub;

    public LeaveController(AppDbContext db, IHubContext<HrmsHub> hub)
    {
        _db = db;
        _hub = hub;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? status)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var query = _db.LeaveRequests.AsQueryable();

        if (role == "Employee")
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == Guid.Parse(userId!));
            if (emp == null) return Ok(new List<object>());
            query = query.Where(l => l.EmployeeId == emp.Id);
        }

        if (!string.IsNullOrEmpty(status))
            query = query.Where(l => l.Status == status);

        var leaves = await query.OrderByDescending(l => l.CreatedAt).ToListAsync();

        var result = new List<object>();
        foreach (var l in leaves)
        {
            var emp = await _db.Employees.FindAsync(l.EmployeeId);
            var user = emp != null ? await _db.Users.FindAsync(emp.UserId) : null;
            var approver = l.ApprovedBy.HasValue ? await _db.Users.FindAsync(l.ApprovedBy.Value) : null;
            result.Add(new
            {
                l.Id, l.LeaveType, l.StartDate, l.EndDate, l.TotalDays,
                l.Reason, l.Status, l.ApprovalNotes, l.CreatedAt, l.ReviewedAt,
                employeeName = user?.Name ?? "",
                employeeCode = emp?.EmployeeCode ?? "",
                approverName = approver?.Name ?? ""
            });
        }
        return Ok(result);
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateLeaveRequest req)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var emp = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == Guid.Parse(userId!));
        if (emp == null) return NotFound(new { message = "Employee record not found" });

        var totalDays = (int)(req.EndDate.Date - req.StartDate.Date).TotalDays + 1;

        var leave = new LeaveRequest
        {
            EmployeeId = emp.Id,
            UserId = emp.UserId,
            LeaveType = req.LeaveType,
            StartDate = req.StartDate.ToUniversalTime(),
            EndDate = req.EndDate.ToUniversalTime(),
            TotalDays = totalDays,
            Reason = req.Reason
        };
        _db.LeaveRequests.Add(leave);
        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "leave_created");
        return Ok(leave);
    }

    [HttpPut("{id}/approve")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Approve(Guid id, [FromBody] ReviewLeaveRequest req)
    {
        var leave = await _db.LeaveRequests.FindAsync(id);
        if (leave == null) return NotFound();

        var approverId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        leave.Status = "Approved";
        leave.ApprovedBy = Guid.Parse(approverId!);
        leave.ApprovalNotes = req.ApprovalNotes;
        leave.ReviewedAt = DateTime.UtcNow;

        // Update employee status
        var emp = await _db.Employees.FindAsync(leave.EmployeeId);
        if (emp != null) emp.EmploymentStatus = "OnLeave";

        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "leave_approved");
        return Ok(leave);
    }

    [HttpPut("{id}/reject")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Reject(Guid id, [FromBody] ReviewLeaveRequest req)
    {
        var leave = await _db.LeaveRequests.FindAsync(id);
        if (leave == null) return NotFound();

        var approverId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        leave.Status = "Rejected";
        leave.ApprovedBy = Guid.Parse(approverId!);
        leave.ApprovalNotes = req.ApprovalNotes;
        leave.ReviewedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "leave_rejected");
        return Ok(leave);
    }

    [HttpPut("{id}/cancel")]
    public async Task<IActionResult> Cancel(Guid id)
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var leave = await _db.LeaveRequests.FindAsync(id);
        if (leave == null) return NotFound();
        if (leave.UserId != Guid.Parse(userId!)) return Forbid();
        if (leave.Status != "Pending") return BadRequest(new { message = "Only pending leaves can be cancelled" });

        leave.Status = "Cancelled";
        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "leave_cancelled");
        return Ok(leave);
    }
}