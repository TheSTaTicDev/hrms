using AIRecruiter.API.Models;
using Microsoft.EntityFrameworkCore;

namespace AIRecruiter.API.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<User> Users => Set<User>();
    public DbSet<Resume> Resumes => Set<Resume>();
    public DbSet<Interview> Interviews => Set<Interview>();

    public DbSet<Department> Departments => Set<Department>();
    public DbSet<Employee> Employees => Set<Employee>();
    public DbSet<AttendanceRecord> AttendanceRecords => Set<AttendanceRecord>();
    public DbSet<LeaveRequest> LeaveRequests => Set<LeaveRequest>();
    public DbSet<PayrollRecord> PayrollRecords => Set<PayrollRecord>();
    public DbSet<PerformanceReview> PerformanceReviews => Set<PerformanceReview>();
    public DbSet<JobPosting> JobPostings => Set<JobPosting>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<Employee>().Property(e => e.Salary).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.BaseSalary).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.GrossSalary).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.NetSalary).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.TaxDeduction).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.ProvidentFund).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.TotalDeductions).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.HouseRentAllowance).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.MedicalAllowance).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.OtherAllowances).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<PayrollRecord>().Property(p => p.OtherDeductions).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<JobPosting>().Property(j => j.SalaryMin).HasColumnType("numeric(18,2)");
        modelBuilder.Entity<JobPosting>().Property(j => j.SalaryMax).HasColumnType("numeric(18,2)");
    }
}