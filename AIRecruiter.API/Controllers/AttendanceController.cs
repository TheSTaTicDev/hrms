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
[Route("api/attendance")]
[Authorize]
public class AttendanceController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IHubContext<HrmsHub> _hub;

    public AttendanceController(AppDbContext db, IHubContext<HrmsHub> hub)
    {
        _db = db;
        _hub = hub;
    }

    private async Task<Employee?> GetCurrentEmployee()
    {
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userId == null) return null;
        return await _db.Employees.FirstOrDefaultAsync(e => e.UserId == Guid.Parse(userId));
    }

    [HttpPost("checkin")]
    public async Task<IActionResult> CheckIn([FromBody] CheckInRequest req)
    {
        var emp = await GetCurrentEmployee();
        if (emp == null) return NotFound(new { message = "Employee record not found" });

        var today = DateTime.UtcNow.Date;
        var existing = await _db.AttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == emp.Id && a.Date == today);

        if (existing != null)
            return BadRequest(new { message = "Already checked in today" });

        var record = new AttendanceRecord
        {
            EmployeeId = emp.Id,
            UserId = emp.UserId,
            Date = today,
            CheckIn = DateTime.UtcNow,
            Status = req.Status,
            Notes = req.Notes ?? ""
        };
        _db.AttendanceRecords.Add(record);
        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "attendance_checkin");
        return Ok(record);
    }

    [HttpPost("checkout")]
    public async Task<IActionResult> CheckOut([FromBody] CheckOutRequest req)
    {
        var emp = await GetCurrentEmployee();
        if (emp == null) return NotFound(new { message = "Employee record not found" });

        var today = DateTime.UtcNow.Date;
        var record = await _db.AttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == emp.Id && a.Date == today);

        if (record == null) return NotFound(new { message = "No check-in found for today" });
        if (record.CheckOut.HasValue) return BadRequest(new { message = "Already checked out today" });

        record.CheckOut = DateTime.UtcNow;
        if (req.Notes != null) record.Notes = req.Notes;
        if (record.CheckIn.HasValue)
        {
            record.HoursWorked = (record.CheckOut.Value - record.CheckIn.Value).TotalHours;
        }

        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "attendance_checkout");
        return Ok(record);
    }

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? month, [FromQuery] int? year, [FromQuery] Guid? employeeId)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var query = _db.AttendanceRecords.AsQueryable();

        if (role == "Employee")
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == Guid.Parse(userId!));
            if (emp == null) return Ok(new List<object>());
            query = query.Where(a => a.EmployeeId == emp.Id);
        }
        else if (employeeId.HasValue)
        {
            query = query.Where(a => a.EmployeeId == employeeId.Value);
        }

        if (month.HasValue) query = query.Where(a => a.Date.Month == month.Value);
        if (year.HasValue) query = query.Where(a => a.Date.Year == year.Value);

        var records = await query.OrderByDescending(a => a.Date).ToListAsync();
        return Ok(records);
    }

    [HttpGet("today")]
    public async Task<IActionResult> GetToday()
    {
        var emp = await GetCurrentEmployee();
        if (emp == null) return Ok(null);
        var today = DateTime.UtcNow.Date;
        var record = await _db.AttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == emp.Id && a.Date == today);
        return Ok(record);
    }

    [HttpGet("report")]
    [Authorize(Roles = "Admin,Manager,Recruiter")]
    public async Task<IActionResult> GetReport([FromQuery] int? month, [FromQuery] int? year)
    {
        var m = month ?? DateTime.UtcNow.Month;
        var y = year ?? DateTime.UtcNow.Year;

        var records = await _db.AttendanceRecords
            .Where(a => a.Date.Month == m && a.Date.Year == y)
            .ToListAsync();

        var employees = await _db.Employees.Where(e => e.EmploymentStatus == "Active").CountAsync();

        return Ok(new
        {
            month = m,
            year = y,
            totalEmployees = employees,
            presentDays = records.Count(r => r.Status == "Present"),
            absentDays = records.Count(r => r.Status == "Absent"),
            wfhDays = records.Count(r => r.Status == "WFH"),
            avgHoursWorked = records.Any() ? records.Average(r => r.HoursWorked) : 0
        });
    }

    [HttpPost("mark-absent")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> MarkAbsent([FromBody] MarkAbsentRequest req)
    {
        var emp = await _db.Employees.FindAsync(req.EmployeeId);
        if (emp == null) return NotFound();

        var existing = await _db.AttendanceRecords
            .FirstOrDefaultAsync(a => a.EmployeeId == req.EmployeeId && a.Date == req.Date.Date);

        if (existing != null)
        {
            existing.Status = "Absent";
        }
        else
        {
            _db.AttendanceRecords.Add(new AttendanceRecord
            {
                EmployeeId = req.EmployeeId,
                UserId = emp.UserId,
                Date = req.Date.ToUniversalTime().Date,
                Status = "Absent"
            });
        }
        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "attendance_marked_absent");
        return Ok(new { message = "Marked absent" });
    }
}

public class MarkAbsentRequest
{
    public Guid EmployeeId { get; set; }
    public DateTime Date { get; set; }
}