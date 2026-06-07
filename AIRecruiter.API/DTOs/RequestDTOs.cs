namespace AIRecruiter.API.DTOs;

public class ResumeExtraction
{
    public string name { get; set; } = "";
    public string email { get; set; } = "";
    public string phone { get; set; } = "";
    public List<string> skills { get; set; } = new();
    public int years_experience { get; set; } = 0;
    public string education { get; set; } = "";
    public List<string> red_flags { get; set; } = new();
    public string summary { get; set; } = "";
}

public class LoginRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
}

public class TextTurnRequest
{
    public string Text { get; set; } = "";
    public string? InterviewId { get; set; }
    public string? ResumeSummary { get; set; }
}

public class UpdateProfileRequest
{
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Email { get; set; } = "";
}

public class RegisterRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "";
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Role { get; set; } = "Employee";
}

public class CreateEmployeeRequest
{
    public string Email { get; set; } = "";
    public string Password { get; set; } = "Welcome@123";
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
    public string Role { get; set; } = "Employee";
    public Guid? DepartmentId { get; set; }
    public string Designation { get; set; } = "";
    public string Gender { get; set; } = "";
    public DateTime? DateOfBirth { get; set; }
    public DateTime JoinDate { get; set; } = DateTime.UtcNow;
    public decimal Salary { get; set; } = 0;
    public string Address { get; set; } = "";
    public string EmergencyContact { get; set; } = "";
}

public class UpdateEmployeeRequest
{
    public string? Name { get; set; }
    public string? Phone { get; set; }
    public string? Email { get; set; }
    public Guid? DepartmentId { get; set; }
    public string? Designation { get; set; }
    public string? Gender { get; set; }
    public DateTime? DateOfBirth { get; set; }
    public decimal? Salary { get; set; }
    public string? EmploymentStatus { get; set; }
    public string? Address { get; set; }
    public string? EmergencyContact { get; set; }
}

public class CheckInRequest
{
    public string? Notes { get; set; }
    public string Status { get; set; } = "Present";
}

public class CheckOutRequest
{
    public string? Notes { get; set; }
}

public class CreateLeaveRequest
{
    public string LeaveType { get; set; } = "Annual";
    public DateTime StartDate { get; set; }
    public DateTime EndDate { get; set; }
    public string Reason { get; set; } = "";
}

public class ReviewLeaveRequest
{
    public string ApprovalNotes { get; set; } = "";
}

public class ProcessPayrollRequest
{
    public Guid EmployeeId { get; set; }
    public int Month { get; set; }
    public int Year { get; set; }
    public decimal? HouseRentAllowance { get; set; }
    public decimal? MedicalAllowance { get; set; }
    public decimal? OtherAllowances { get; set; }
    public decimal? TaxDeduction { get; set; }
    public decimal? ProvidentFund { get; set; }
    public decimal? OtherDeductions { get; set; }
}

public class CreatePerformanceReviewRequest
{
    public Guid EmployeeId { get; set; }
    public string ReviewPeriod { get; set; } = "";
    public int Rating { get; set; } = 3;
    public string Comments { get; set; } = "";
    public string Goals { get; set; } = "";
    public string Strengths { get; set; } = "";
    public string Improvements { get; set; } = "";
}

public class UpdatePerformanceReviewRequest
{
    public int? Rating { get; set; }
    public string? Comments { get; set; }
    public string? Goals { get; set; }
    public string? Strengths { get; set; }
    public string? Improvements { get; set; }
    public string? Status { get; set; }
}

public class CreateJobPostingRequest
{
    public string Title { get; set; } = "";
    public string Department { get; set; } = "";
    public string Description { get; set; } = "";
    public string RequiredSkills { get; set; } = "";
    public int RequiredExperience { get; set; } = 0;
    public string Location { get; set; } = "";
    public string EmploymentType { get; set; } = "Full-time";
    public decimal? SalaryMin { get; set; }
    public decimal? SalaryMax { get; set; }
}

public class UpdateJobPostingRequest
{
    public string? Title { get; set; }
    public string? Description { get; set; }
    public string? RequiredSkills { get; set; }
    public int? RequiredExperience { get; set; }
    public string? Location { get; set; }
    public string? EmploymentType { get; set; }
    public decimal? SalaryMin { get; set; }
    public decimal? SalaryMax { get; set; }
    public string? Status { get; set; }
}

public class CreateDepartmentRequest
{
    public string Name { get; set; } = "";
    public string Description { get; set; } = "";
    public Guid? ManagerId { get; set; }
}