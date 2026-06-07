using AIRecruiter.API.Data;
using AIRecruiter.API.DTOs;
using AIRecruiter.API.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace AIRecruiter.API.Controllers;

[ApiController]
[Route("api/departments")]
[Authorize]
public class DepartmentController : ControllerBase
{
    private readonly AppDbContext _db;
    public DepartmentController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var depts = await _db.Departments.OrderBy(d => d.Name).ToListAsync();
        var result = new List<object>();
        foreach (var d in depts)
        {
            var count = await _db.Employees.CountAsync(e => e.DepartmentId == d.Id && e.EmploymentStatus == "Active");
            var manager = d.ManagerId.HasValue ? await _db.Users.FindAsync(d.ManagerId.Value) : null;
            result.Add(new { d.Id, d.Name, d.Description, d.ManagerId, managerName = manager?.Name ?? "", employeeCount = count });
        }
        return Ok(result);
    }

    [HttpPost]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Create([FromBody] CreateDepartmentRequest req)
    {
        var dept = new Department { Name = req.Name, Description = req.Description, ManagerId = req.ManagerId };
        _db.Departments.Add(dept);
        await _db.SaveChangesAsync();
        return Ok(dept);
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Update(Guid id, [FromBody] CreateDepartmentRequest req)
    {
        var dept = await _db.Departments.FindAsync(id);
        if (dept == null) return NotFound();
        dept.Name = req.Name;
        dept.Description = req.Description;
        if (req.ManagerId.HasValue) dept.ManagerId = req.ManagerId;
        await _db.SaveChangesAsync();
        return Ok(dept);
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var dept = await _db.Departments.FindAsync(id);
        if (dept == null) return NotFound();
        _db.Departments.Remove(dept);
        await _db.SaveChangesAsync();
        return Ok(new { message = "Deleted" });
    }
}