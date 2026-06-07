namespace AIRecruiter.API.Models;

public class Employee
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; } 
    public Guid? DepartmentId { get; set; }
    public string EmployeeCode { get; set; } = "";
    public string Designation { get; set; } = "";
    public string Gender { get; set; } = "";
    public DateTime? DateOfBirth { get; set; }
    public DateTime JoinDate { get; set; } = DateTime.UtcNow;
    public decimal Salary { get; set; } = 0;
    public string EmploymentStatus { get; set; } = "Active";
    public string Address { get; set; } = "";
    public string EmergencyContact { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;
}