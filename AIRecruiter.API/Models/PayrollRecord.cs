namespace AIRecruiter.API.Models;

public class PayrollRecord
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid EmployeeId { get; set; }
    public Guid UserId { get; set; }
    public int Month { get; set; }
    public int Year { get; set; }
    public decimal BaseSalary { get; set; }
    public decimal HouseRentAllowance { get; set; } = 0;
    public decimal MedicalAllowance { get; set; } = 0;
    public decimal OtherAllowances { get; set; } = 0;
    public decimal GrossSalary { get; set; }
    public decimal TaxDeduction { get; set; } = 0;
    public decimal ProvidentFund { get; set; } = 0;
    public decimal OtherDeductions { get; set; } = 0;
    public decimal TotalDeductions { get; set; }
    public decimal NetSalary { get; set; }
    public int PresentDays { get; set; } = 0;
    public int AbsentDays { get; set; } = 0;
    public string Status { get; set; } = "Pending";
    public Guid? ProcessedBy { get; set; }
    public DateTime? ProcessedAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}