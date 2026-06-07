using AIRecruiter.API.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/dashboard")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly AppDbContext _db;
    public DashboardController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> Get()
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        if (userId == null) return Unauthorized();

        var uid = Guid.Parse(userId);
        var today = DateTime.UtcNow.Date;
        var thisMonth = DateTime.UtcNow.Month;
        var thisYear = DateTime.UtcNow.Year;

        if (role == "Admin")
        {
            var totalEmployees = await _db.Employees.CountAsync(e => e.EmploymentStatus == "Active");
            var onLeave = await _db.Employees.CountAsync(e => e.EmploymentStatus == "OnLeave");
            var totalDepts = await _db.Departments.CountAsync();
            var openJobs = await _db.JobPostings.CountAsync(j => j.Status == "Open");
            var pendingLeaves = await _db.LeaveRequests.CountAsync(l => l.Status == "Pending");
            var totalResumes = await _db.Resumes.CountAsync();
            var totalInterviews = await _db.Interviews.CountAsync();
            var processedPayroll = await _db.PayrollRecords
                .CountAsync(p => p.Month == thisMonth && p.Year == thisYear && p.Status == "Processed");
            var todayAttendance = await _db.AttendanceRecords
                .CountAsync(a => a.Date == today && (a.Status == "Present" || a.Status == "WFH"));
            var totalPayrollThisMonth = await _db.PayrollRecords
                .Where(p => p.Month == thisMonth && p.Year == thisYear)
                .SumAsync(p => (decimal?)p.NetSalary) ?? 0;
            var avgRating = await _db.PerformanceReviews
                .AverageAsync(r => (double?)r.Rating) ?? 0;

            var recentEmployees = await (
                from e in _db.Employees
                join u in _db.Users on e.UserId equals u.Id
                orderby e.JoinDate descending
                select new { e.Id, u.Name, e.Designation, e.JoinDate, e.EmploymentStatus }
            ).Take(5).ToListAsync();

            var deptStats = await (
                from d in _db.Departments
                join e in _db.Employees on d.Id equals e.DepartmentId into empGroup
                select new { d.Name, count = empGroup.Count(e => e.EmploymentStatus == "Active") }
            ).ToListAsync();

            return Ok(new
            {
                role,
                totalEmployees, onLeave, totalDepts, openJobs,
                pendingLeaves, totalResumes, totalInterviews,
                processedPayroll, todayAttendance, totalPayrollThisMonth,
                avgPerformanceRating = Math.Round(avgRating, 1),
                recentEmployees, deptStats
            });
        }
        else if (role == "Manager")
        {
            var totalEmployees = await _db.Employees.CountAsync(e => e.EmploymentStatus == "Active");
            var pendingLeaves = await _db.LeaveRequests.CountAsync(l => l.Status == "Pending");
            var todayAttendance = await _db.AttendanceRecords
                .CountAsync(a => a.Date == today && (a.Status == "Present" || a.Status == "WFH"));
            var openJobs = await _db.JobPostings.CountAsync(j => j.Status == "Open");
            var totalReviews = await _db.PerformanceReviews.CountAsync(r => r.ReviewerId == uid);
            var avgRating = await _db.PerformanceReviews.Where(r => r.ReviewerId == uid)
                .AverageAsync(r => (double?)r.Rating) ?? 0;

            return Ok(new
            {
                role, totalEmployees, pendingLeaves, todayAttendance,
                openJobs, totalReviews, avgPerformanceRating = Math.Round(avgRating, 1)
            });
        }
        else if (role == "Recruiter")
        {
            var totalResumes = await _db.Resumes.CountAsync();
            var totalInterviews = await _db.Interviews.CountAsync();
            var openJobs = await _db.JobPostings.CountAsync(j => j.Status == "Open");
            var closedJobs = await _db.JobPostings.CountAsync(j => j.Status == "Closed");
            var pendingLeaves = await _db.LeaveRequests.CountAsync(l => l.Status == "Pending");

            return Ok(new { role, totalResumes, totalInterviews, openJobs, closedJobs, pendingLeaves });
        }
        else
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == uid);
            if (emp == null) return Ok(new { role, message = "Employee record not linked" });

            var todayRecord = await _db.AttendanceRecords
                .FirstOrDefaultAsync(a => a.EmployeeId == emp.Id && a.Date == today);
            var monthAttendance = await _db.AttendanceRecords
                .CountAsync(a => a.EmployeeId == emp.Id && a.Date.Month == thisMonth && a.Date.Year == thisYear);
            var pendingLeaves = await _db.LeaveRequests
                .CountAsync(l => l.EmployeeId == emp.Id && l.Status == "Pending");
            var approvedLeaves = await _db.LeaveRequests
                .CountAsync(l => l.EmployeeId == emp.Id && l.Status == "Approved");
            var myPayslips = await _db.PayrollRecords
                .CountAsync(p => p.EmployeeId == emp.Id);
            var latestPayslip = await _db.PayrollRecords
                .Where(p => p.EmployeeId == emp.Id)
                .OrderByDescending(p => p.Year).ThenByDescending(p => p.Month)
                .FirstOrDefaultAsync();
            var myReviews = await _db.PerformanceReviews
                .CountAsync(r => r.EmployeeId == emp.Id);
            var avgRating = await _db.PerformanceReviews.Where(r => r.EmployeeId == emp.Id)
                .AverageAsync(r => (double?)r.Rating) ?? 0;

            return Ok(new
            {
                role,
                emp.EmployeeCode, emp.Designation, emp.JoinDate, emp.Salary,
                emp.EmploymentStatus,
                todayCheckedIn = todayRecord?.CheckIn != null,
                todayCheckedOut = todayRecord?.CheckOut != null,
                monthAttendance, pendingLeaves, approvedLeaves,
                myPayslips, latestNetSalary = latestPayslip?.NetSalary ?? 0,
                myReviews, avgPerformanceRating = Math.Round(avgRating, 1)
            });
        }
    }
}