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
[Route("api/employees")]
[Authorize]
public class EmployeeController : ControllerBase
{
    private readonly AppDbContext _db;
    private readonly IHubContext<HrmsHub> _hub;

    public EmployeeController(AppDbContext db, IHubContext<HrmsHub> hub)
    {
        _db = db;
        _hub = hub;
    }

    [HttpGet]
    public async Task<IActionResult> GetAll()
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var query = from emp in _db.Employees
                    join usr in _db.Users on emp.UserId equals usr.Id
                    join dept in _db.Departments on emp.DepartmentId equals dept.Id into deptGroup
                    from dept in deptGroup.DefaultIfEmpty()
                    select new
                    {
                        emp.Id, emp.EmployeeCode, emp.Designation, emp.Salary,
                        emp.JoinDate, emp.EmploymentStatus, emp.Gender,
                        emp.DateOfBirth, emp.Address, emp.EmergencyContact,
                        emp.DepartmentId, emp.UserId,
                        departmentName = dept != null ? dept.Name : "",
                        usr.Name, usr.Email, usr.Phone, usr.Role
                    };

        if (role == "Employee")
        {
            query = query.Where(e => e.UserId == Guid.Parse(userId!));
        }

        var result = await query.OrderBy(e => e.Name).ToListAsync();
        return Ok(result);
    }

    [HttpGet("{id}")]
    public async Task<IActionResult> GetById(Guid id)
    {
        var role = User.FindFirst(ClaimTypes.Role)?.Value;
        var userId = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;

        var emp = await _db.Employees.FindAsync(id);
        if (emp == null) return NotFound();

        if (role == "Employee" && emp.UserId != Guid.Parse(userId!))
            return Forbid();

        var user = await _db.Users.FindAsync(emp.UserId);
        var dept = emp.DepartmentId.HasValue ? await _db.Departments.FindAsync(emp.DepartmentId.Value) : null;

        return Ok(new
        {
            emp.Id, emp.EmployeeCode, emp.Designation, emp.Salary,
            emp.JoinDate, emp.EmploymentStatus, emp.Gender,
            emp.DateOfBirth, emp.Address, emp.EmergencyContact,
            emp.DepartmentId, emp.UserId,
            departmentName = dept?.Name ?? "",
            user?.Name, user?.Email, user?.Phone, user?.Role
        });
    }

    [HttpPost]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Create([FromBody] CreateEmployeeRequest req)
    {
        if (await _db.Users.AnyAsync(u => u.Email == req.Email))
            return BadRequest(new { message = "Email already exists" });

        var user = new User
        {
            Email = req.Email,
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(req.Password),
            Name = req.Name,
            Phone = req.Phone,
            Role = req.Role
        };
        _db.Users.Add(user);

        var count = await _db.Employees.CountAsync();
        var emp = new Employee
        {
            UserId = user.Id,
            DepartmentId = req.DepartmentId,
            EmployeeCode = $"EMP{(count + 1):D3}",
            Designation = req.Designation,
            Gender = req.Gender,
            DateOfBirth = req.DateOfBirth?.ToUniversalTime(),
            JoinDate = req.JoinDate.ToUniversalTime(),
            Salary = req.Salary,
            Address = req.Address,
            EmergencyContact = req.EmergencyContact
        };
        _db.Employees.Add(emp);
        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "employee_created");

        return Ok(new { emp.Id, emp.EmployeeCode, user.Name, user.Email });
    }

    [HttpPut("{id}")]
    [Authorize(Roles = "Admin,Manager")]
    public async Task<IActionResult> Update(Guid id, [FromBody] UpdateEmployeeRequest req)
    {
        var emp = await _db.Employees.FindAsync(id);
        if (emp == null) return NotFound();

        var user = await _db.Users.FindAsync(emp.UserId);
        if (user == null) return NotFound();

        if (req.Name != null) user.Name = req.Name;
        if (req.Phone != null) user.Phone = req.Phone;
        if (req.Email != null) user.Email = req.Email;
        if (req.DepartmentId.HasValue) emp.DepartmentId = req.DepartmentId;
        if (req.Designation != null) emp.Designation = req.Designation;
        if (req.Gender != null) emp.Gender = req.Gender;
        if (req.DateOfBirth.HasValue) emp.DateOfBirth = req.DateOfBirth.Value.ToUniversalTime();
        if (req.Salary.HasValue) emp.Salary = req.Salary.Value;
        if (req.EmploymentStatus != null) emp.EmploymentStatus = req.EmploymentStatus;
        if (req.Address != null) emp.Address = req.Address;
        if (req.EmergencyContact != null) emp.EmergencyContact = req.EmergencyContact;
        emp.UpdatedAt = DateTime.UtcNow;

        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "employee_updated");
        return Ok(new { emp.Id, user.Name, user.Email, emp.Designation });
    }

    [HttpDelete("{id}")]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> Delete(Guid id)
    {
        var emp = await _db.Employees.FindAsync(id);
        if (emp == null) return NotFound();

        emp.EmploymentStatus = "Inactive";
        emp.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync();
        await _hub.Clients.All.SendAsync("HrmsUpdated", "employee_deleted");
        return Ok(new { message = "Employee deactivated" });
    }
}