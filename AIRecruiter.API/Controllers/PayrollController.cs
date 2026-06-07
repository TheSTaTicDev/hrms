using AIRecruiter.API.Data;
using AIRecruiter.API.DTOs;
using AIRecruiter.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/payroll")]
[Authorize]
public class PayrollController : ControllerBase
{
    private readonly AppDbContext _db;
    public PayrollController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] int? month, [FromQuery] int? year)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var query = _db.PayrollRecords.AsQueryable();

        if (role == "Employee")
        {
            var emp = await _db.Employees.FirstOrDefaultAsync(e => e.UserId == Guid.Parse(userId!));
            if (emp == null) return Ok(new List<object>());
            query = query.Where(p => p.EmployeeId == emp.Id);
        }

        if (month.HasValue) query = query.Where(p => p.Month == month.Value);
        if (year.HasValue) query = query.Where(p => p.Year == year.Value);

        var records = await query.OrderByDescending(p => p.Year).ThenByDescending(p => p.Month).ToListAsync();

        var result = new List<object>();
        foreach (var p in records)
        {
            var emp = await _db.Employees.FindAsync(p.EmployeeId);
            var user = emp != null ? await _db.Users.FindAsync(emp.UserId) : null;
            result.Add(new
            {
                p.Id, p.Month, p.Year, p.BaseSalary, p.HouseRentAllowance,
                p.MedicalAllowance, p.OtherAllowances, p.GrossSalary,
                p.TaxDeduction, p.ProvidentFund, p.OtherDeductions,
                p.TotalDeductions, p.NetSalary, p.PresentDays, p.AbsentDays,
                p.Status, p.ProcessedAt,
                employeeName = user?.Name ?? "",
                employeeCode = emp?.EmployeeCode ?? "",
                designation = emp?.Designation ?? ""
            });
        }
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var payroll = await _db.PayrollRecords.FindAsync(id);
        if (payroll == null) return NotFound();

        if (role == "Employee" && payroll.UserId != Guid.Parse(userId!))
            return Forbid();

        var emp = await _db.Employees.FindAsync(payroll.EmployeeId);
        var user = emp != null ? await _db.Users.FindAsync(emp.UserId) : null;

        return Ok(new
        {
            payroll.Id, payroll.Month, payroll.Year, payroll.BaseSalary,
            payroll.HouseRentAllowance, payroll.MedicalAllowance, payroll.OtherAllowances,
            payroll.GrossSalary, payroll.TaxDeduction, payroll.ProvidentFund,
            payroll.OtherDeductions, payroll.TotalDeductions, payroll.NetSalary,
            payroll.PresentDays, payroll.AbsentDays, payroll.Status, payroll.ProcessedAt,
            employeeName = user?.Name ?? "",
            employeeCode = emp?.EmployeeCode ?? "",
            designation = emp?.Designation ?? ""
        });
    }

    [HttpPost("process")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Process([FromBody] ProcessPayrollRequest req)
    {
        var emp = await _db.Employees.FindAsync(req.EmployeeId);
        if (emp == null) return NotFound(new { message = "Employee not found" });

        // Check not already processed
        var existing = await _db.PayrollRecords.FirstOrDefaultAsync(p =>
            p.EmployeeId == req.EmployeeId && p.Month == req.Month && p.Year == req.Year);
        if (existing != null) return BadRequest(new { message = "Payroll already processed for this month" });

        // Calculate attendance
        var attendance = await _db.AttendanceRecords
            .Where(a => a.EmployeeId == req.EmployeeId && a.Date.Month == req.Month && a.Date.Year == req.Year)
            .ToListAsync();
        var presentDays = attendance.Count(a => a.Status == "Present" || a.Status == "WFH");
        var absentDays = attendance.Count(a => a.Status == "Absent");

        var hra = req.HouseRentAllowance ?? emp.Salary * 0.20m;
        var medical = req.MedicalAllowance ?? 1500m;
        var other = req.OtherAllowances ?? 0m;
        var gross = emp.Salary + hra + medical + other;

        var tax = req.TaxDeduction ?? gross * 0.10m;
        var pf = req.ProvidentFund ?? emp.Salary * 0.12m;
        var otherDed = req.OtherDeductions ?? 0m;
        var totalDed = tax + pf + otherDed;

        var processedById = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var payroll = new PayrollRecord
        {
            EmployeeId = emp.Id,
            UserId = emp.UserId,
            Month = req.Month,
            Year = req.Year,
            BaseSalary = emp.Salary,
            HouseRentAllowance = hra,
            MedicalAllowance = medical,
            OtherAllowances = other,
            GrossSalary = gross,
            TaxDeduction = tax,
            ProvidentFund = pf,
            OtherDeductions = otherDed,
            TotalDeductions = totalDed,
            NetSalary = gross - totalDed,
            PresentDays = presentDays,
            AbsentDays = absentDays,
            Status = "Processed",
            ProcessedBy = processedById != null ? Guid.Parse(processedById) : null,
            ProcessedAt = DateTime.UtcNow
        };

        _db.PayrollRecords.Add(payroll);
        await _db.SaveChangesAsync();
        return Ok(payroll);
    }

    [HttpPost("bulk-process")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> BulkProcess([FromQuery] int month, [FromQuery] int year)
    {
        var employees = await _db.Employees.Where(e => e.EmploymentStatus == "Active").ToListAsync();
        var processedById = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
        var results = new List<object>();

        foreach (var emp in employees)
        {
            var existing = await _db.PayrollRecords.FirstOrDefaultAsync(p =>
                p.EmployeeId == emp.Id && p.Month == month && p.Year == year);
            if (existing != null) continue;

            var attendance = await _db.AttendanceRecords
                .Where(a => a.EmployeeId == emp.Id && a.Date.Month == month && a.Date.Year == year)
                .ToListAsync();
            var presentDays = attendance.Count(a => a.Status == "Present" || a.Status == "WFH");
            var absentDays = attendance.Count(a => a.Status == "Absent");

            var hra = emp.Salary * 0.20m;
            var medical = 1500m;
            var gross = emp.Salary + hra + medical;
            var tax = gross * 0.10m;
            var pf = emp.Salary * 0.12m;
            var totalDed = tax + pf;

            var payroll = new PayrollRecord
            {
                EmployeeId = emp.Id,
                UserId = emp.UserId,
                Month = month,
                Year = year,
                BaseSalary = emp.Salary,
                HouseRentAllowance = hra,
                MedicalAllowance = medical,
                GrossSalary = gross,
                TaxDeduction = tax,
                ProvidentFund = pf,
                TotalDeductions = totalDed,
                NetSalary = gross - totalDed,
                PresentDays = presentDays,
                AbsentDays = absentDays,
                Status = "Processed",
                ProcessedBy = processedById != null ? Guid.Parse(processedById) : null,
                ProcessedAt = DateTime.UtcNow
            };
            _db.PayrollRecords.Add(payroll);
            results.Add(new { emp.EmployeeCode, netSalary = payroll.NetSalary });
        }

        await _db.SaveChangesAsync();
        return Ok(new { processed = results.Count, records = results });
    }
}