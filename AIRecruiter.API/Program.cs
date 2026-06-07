using AIRecruiter.API.Data;
using AIRecruiter.API.Hubs;
using AIRecruiter.API.Services;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(o =>
    o.UseNpgsql(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddCors(o => o.AddDefaultPolicy(p =>
    p.WithOrigins("http://localhost:3000", "http://localhost:5173")
     .AllowAnyHeader()
     .AllowAnyMethod()
     .AllowCredentials()));

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidateAudience = true,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            ValidIssuer = builder.Configuration["Jwt:Issuer"],
            ValidAudience = builder.Configuration["Jwt:Audience"],
            IssuerSigningKey = new SymmetricSecurityKey(
                Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"]!))
        };
        options.Events = new JwtBearerEvents
        {
            OnMessageReceived = ctx =>
            {
                var token = ctx.Request.Query["access_token"];
                var path = ctx.HttpContext.Request.Path;
                if (!string.IsNullOrEmpty(token) && path.StartsWithSegments("/hubs"))
                {
                    ctx.Token = token;
                }
                return Task.CompletedTask;
            }
        };
    });

builder.Services.AddAuthorization();
builder.Services.AddSignalR(options =>
{
    options.EnableDetailedErrors = true;
    options.MaximumReceiveMessageSize = 10 * 1024 * 1024;
});
builder.Services.AddControllers();
builder.Services.AddHttpClient();
builder.Services.AddScoped<OllamaService>();
builder.Services.AddEndpointsApiExplorer();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    bool resetDb = true;
    if (resetDb)
    {
        db.Database.EnsureDeleted();
        Console.WriteLine("[Startup] Database deleted. Starting fresh.");
    }

    db.Database.EnsureCreated();
    try
    {
        db.Database.ExecuteSqlRaw(@"
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""Name"" TEXT NOT NULL DEFAULT '';
            ALTER TABLE ""Users"" ADD COLUMN IF NOT EXISTS ""Phone"" TEXT NOT NULL DEFAULT '';
            ALTER TABLE ""Interviews"" ADD COLUMN IF NOT EXISTS ""CandidateName"" TEXT NOT NULL DEFAULT '';
            ALTER TABLE ""Interviews"" ADD COLUMN IF NOT EXISTS ""CandidatePhone"" TEXT NOT NULL DEFAULT '';
            ALTER TABLE ""Interviews"" ADD COLUMN IF NOT EXISTS ""CandidateEmail"" TEXT NOT NULL DEFAULT '';
            ALTER TABLE ""Interviews"" ADD COLUMN IF NOT EXISTS ""ExtractedJson"" TEXT;
        ");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[Startup] Column migration warning (safe to ignore if columns already exist): {ex.Message}");
    }

    try
    {
        db.Database.ExecuteSqlRaw(@"
            CREATE TABLE IF NOT EXISTS ""Departments"" (
                ""Id"" UUID PRIMARY KEY,
                ""Name"" TEXT NOT NULL DEFAULT '',
                ""Description"" TEXT NOT NULL DEFAULT '',
                ""ManagerId"" UUID,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            CREATE TABLE IF NOT EXISTS ""Employees"" (
                ""Id"" UUID PRIMARY KEY,
                ""UserId"" UUID NOT NULL,
                ""DepartmentId"" UUID,
                ""EmployeeCode"" TEXT NOT NULL DEFAULT '',
                ""Designation"" TEXT NOT NULL DEFAULT '',
                ""Gender"" TEXT NOT NULL DEFAULT '',
                ""DateOfBirth"" TIMESTAMPTZ,
                ""JoinDate"" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                ""Salary"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""EmploymentStatus"" TEXT NOT NULL DEFAULT 'Active',
                ""Address"" TEXT NOT NULL DEFAULT '',
                ""EmergencyContact"" TEXT NOT NULL DEFAULT '',
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                ""UpdatedAt"" TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            CREATE TABLE IF NOT EXISTS ""AttendanceRecords"" (
                ""Id"" UUID PRIMARY KEY,
                ""EmployeeId"" UUID NOT NULL,
                ""UserId"" UUID NOT NULL,
                ""Date"" DATE NOT NULL,
                ""CheckIn"" TIMESTAMPTZ,
                ""CheckOut"" TIMESTAMPTZ,
                ""Status"" TEXT NOT NULL DEFAULT 'Present',
                ""Notes"" TEXT NOT NULL DEFAULT '',
                ""HoursWorked"" DOUBLE PRECISION NOT NULL DEFAULT 0
            );
            CREATE TABLE IF NOT EXISTS ""LeaveRequests"" (
                ""Id"" UUID PRIMARY KEY,
                ""EmployeeId"" UUID NOT NULL,
                ""UserId"" UUID NOT NULL,
                ""LeaveType"" TEXT NOT NULL DEFAULT 'Annual',
                ""StartDate"" TIMESTAMPTZ NOT NULL,
                ""EndDate"" TIMESTAMPTZ NOT NULL,
                ""TotalDays"" INT NOT NULL DEFAULT 1,
                ""Reason"" TEXT NOT NULL DEFAULT '',
                ""Status"" TEXT NOT NULL DEFAULT 'Pending',
                ""ApprovedBy"" UUID,
                ""ApprovalNotes"" TEXT NOT NULL DEFAULT '',
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                ""ReviewedAt"" TIMESTAMPTZ
            );
            CREATE TABLE IF NOT EXISTS ""PayrollRecords"" (
                ""Id"" UUID PRIMARY KEY,
                ""EmployeeId"" UUID NOT NULL,
                ""UserId"" UUID NOT NULL,
                ""Month"" INT NOT NULL,
                ""Year"" INT NOT NULL,
                ""BaseSalary"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""HouseRentAllowance"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""MedicalAllowance"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""OtherAllowances"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""GrossSalary"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TaxDeduction"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""ProvidentFund"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""OtherDeductions"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""TotalDeductions"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""NetSalary"" NUMERIC(18,2) NOT NULL DEFAULT 0,
                ""PresentDays"" INT NOT NULL DEFAULT 0,
                ""AbsentDays"" INT NOT NULL DEFAULT 0,
                ""Status"" TEXT NOT NULL DEFAULT 'Pending',
                ""ProcessedBy"" UUID,
                ""ProcessedAt"" TIMESTAMPTZ,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
            CREATE TABLE IF NOT EXISTS ""PerformanceReviews"" (
                ""Id"" UUID PRIMARY KEY,
                ""EmployeeId"" UUID NOT NULL,
                ""ReviewerId"" UUID NOT NULL,
                ""ReviewPeriod"" TEXT NOT NULL DEFAULT '',
                ""Rating"" INT NOT NULL DEFAULT 3,
                ""Comments"" TEXT NOT NULL DEFAULT '',
                ""Goals"" TEXT NOT NULL DEFAULT '',
                ""Strengths"" TEXT NOT NULL DEFAULT '',
                ""Improvements"" TEXT NOT NULL DEFAULT '',
                ""Status"" TEXT NOT NULL DEFAULT 'Draft',
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                ""SubmittedAt"" TIMESTAMPTZ
            );
            CREATE TABLE IF NOT EXISTS ""JobPostings"" (
                ""Id"" UUID PRIMARY KEY,
                ""Title"" TEXT NOT NULL DEFAULT '',
                ""Department"" TEXT NOT NULL DEFAULT '',
                ""Description"" TEXT NOT NULL DEFAULT '',
                ""RequiredSkills"" TEXT NOT NULL DEFAULT '',
                ""RequiredExperience"" INT NOT NULL DEFAULT 0,
                ""Location"" TEXT NOT NULL DEFAULT '',
                ""EmploymentType"" TEXT NOT NULL DEFAULT 'Full-time',
                ""SalaryMin"" NUMERIC(18,2),
                ""SalaryMax"" NUMERIC(18,2),
                ""Status"" TEXT NOT NULL DEFAULT 'Open',
                ""CreatedBy"" UUID NOT NULL,
                ""CreatedAt"" TIMESTAMPTZ NOT NULL DEFAULT NOW(),
                ""ClosedAt"" TIMESTAMPTZ,
                ""ApplicationsCount"" INT NOT NULL DEFAULT 0
            );
        ");
        Console.WriteLine("[Startup] HRMS tables ensured.");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[Startup] HRMS table creation warning: {ex.Message}");
    }

    try
    {
        var db2 = scope.ServiceProvider.GetRequiredService<AppDbContext>();

        var upsertUsers = new[]
{
    (Id: "00000000-0000-0000-0000-000000000001", Email: "admin@hrms.com",     Pass: "admin123",     Role: "Admin",     Name: "Aryan Choudhary", Phone: "+91-9876500001"),
    (Id: "00000000-0000-0000-0000-000000000002", Email: "recruiter@hrms.com", Pass: "recruiter123", Role: "Recruiter", Name: "Bhuvan N",        Phone: "+91-9876500002"),
    (Id: "00000000-0000-0000-0000-000000000003", Email: "manager@hrms.com",   Pass: "manager123",   Role: "Manager",   Name: "Prabal S Gowda",  Phone: "+91-9876500003"),
    (Id: "00000000-0000-0000-0000-000000000004", Email: "employee@hrms.com",  Pass: "employee123",  Role: "Employee",  Name: "Devansh Verma",   Phone: "+91-9876500004"),
    (Id: "00000000-0000-0000-0000-000000000005", Email: "employee2@hrms.com", Pass: "employee123",  Role: "Employee",  Name: "D Rama",         Phone: "+91-9876500005"),
    (Id: "00000000-0000-0000-0000-000000000006", Email: "employee3@hrms.com", Pass: "employee123",  Role: "Employee",  Name: "Harthik Dwivedi", Phone: "+91-9876500006"),
    (Id: "11111111-1111-1111-1111-111111111111", Email: "candidate@test.com", Pass: "pass123",      Role: "Candidate", Name: "Aarya Naik",      Phone: "+91-9876500007"),
};

        foreach (var u in upsertUsers)
        {
            var hash = BCrypt.Net.BCrypt.HashPassword(u.Pass);
            db2.Database.ExecuteSqlRaw($@"
                INSERT INTO ""Users"" (""Id"", ""Email"", ""Name"", ""PasswordHash"", ""Phone"", ""Role"")
                VALUES ('{u.Id}'::uuid, '{u.Email}', '{u.Name}', '{hash}', '{u.Phone}', '{u.Role}')
                ON CONFLICT (""Id"") DO UPDATE SET
                    ""Email"" = EXCLUDED.""Email"",
                    ""Name""  = EXCLUDED.""Name"",
                    ""PasswordHash"" = EXCLUDED.""PasswordHash"",
                    ""Role""  = EXCLUDED.""Role""
            ");
            Console.WriteLine($"[Startup] Upserted user: {u.Email}");
        }

        var deptEngId  = Guid.Parse("00000000-0000-0000-0001-000000000001");
        var deptHRId   = Guid.Parse("00000000-0000-0000-0001-000000000002");
        var deptFinId  = Guid.Parse("00000000-0000-0000-0001-000000000003");
        var adminId    = Guid.Parse("00000000-0000-0000-0000-000000000001");
        var managerId  = Guid.Parse("00000000-0000-0000-0000-000000000003");
        var recruiterId= Guid.Parse("00000000-0000-0000-0000-000000000002");

        if (!db2.Departments.Any())
        {
            db2.Departments.AddRange(
                new AIRecruiter.API.Models.Department { Id = deptEngId,  Name = "Engineering",     Description = "Software & Systems Engineering", ManagerId = managerId,  CreatedAt = new DateTime(2025,1,1,0,0,0,DateTimeKind.Utc) },
                new AIRecruiter.API.Models.Department { Id = deptHRId,   Name = "Human Resources", Description = "HR & Talent Acquisition",       ManagerId = recruiterId, CreatedAt = new DateTime(2025,1,1,0,0,0,DateTimeKind.Utc) },
                new AIRecruiter.API.Models.Department { Id = deptFinId,  Name = "Finance",          Description = "Accounts & Payroll",            ManagerId = adminId,    CreatedAt = new DateTime(2025,1,1,0,0,0,DateTimeKind.Utc) }
            );
            db2.SaveChanges();
            Console.WriteLine("[Startup] Seeded departments.");
        }

        if (!db2.Employees.Any())
        {
            var empAdminId      = Guid.Parse("00000000-0000-0000-0002-000000000001");
            var empManagerId    = Guid.Parse("00000000-0000-0000-0002-000000000002");
            var empRecruiterIdx = Guid.Parse("00000000-0000-0000-0002-000000000003");
            var empEmployeeId   = Guid.Parse("00000000-0000-0000-0002-000000000004");
            var empEmployee2Id  = Guid.Parse("00000000-0000-0000-0002-000000000005");
            var empEmployee3Id  = Guid.Parse("00000000-0000-0000-0002-000000000006");
            var employeeId      = Guid.Parse("00000000-0000-0000-0000-000000000004");
            var employee2Id     = Guid.Parse("00000000-0000-0000-0000-000000000005");
            var employee3Id     = Guid.Parse("00000000-0000-0000-0000-000000000006");

            db2.Employees.AddRange(
                new AIRecruiter.API.Models.Employee { Id = empAdminId,      UserId = adminId,     DepartmentId = deptFinId, EmployeeCode = "EMP001", Designation = "Management Admin", Salary = 120000, JoinDate = new DateTime(2022,3,1,0,0,0,DateTimeKind.Utc), EmploymentStatus = "Active", CreatedAt = new DateTime(2022,3,1,0,0,0,DateTimeKind.Utc), UpdatedAt = new DateTime(2022,3,1,0,0,0,DateTimeKind.Utc) },
                new AIRecruiter.API.Models.Employee { Id = empManagerId,    UserId = managerId,   DepartmentId = deptEngId, EmployeeCode = "EMP002", Designation = "Senior Manager",   Salary = 100000, JoinDate = new DateTime(2022,6,1,0,0,0,DateTimeKind.Utc), EmploymentStatus = "Active", CreatedAt = new DateTime(2022,6,1,0,0,0,DateTimeKind.Utc), UpdatedAt = new DateTime(2022,6,1,0,0,0,DateTimeKind.Utc) },
                new AIRecruiter.API.Models.Employee { Id = empRecruiterIdx, UserId = recruiterId, DepartmentId = deptHRId,  EmployeeCode = "EMP003", Designation = "HR Recruiter",     Salary =  75000, JoinDate = new DateTime(2023,1,15,0,0,0,DateTimeKind.Utc), EmploymentStatus = "Active", CreatedAt = new DateTime(2023,1,15,0,0,0,DateTimeKind.Utc), UpdatedAt = new DateTime(2023,1,15,0,0,0,DateTimeKind.Utc) },
                new AIRecruiter.API.Models.Employee { Id = empEmployeeId,   UserId = employeeId,  DepartmentId = deptEngId, EmployeeCode = "EMP004", Designation = "Software Engineer",Salary =  85000, JoinDate = new DateTime(2024,3,1,0,0,0,DateTimeKind.Utc), EmploymentStatus = "Active", CreatedAt = new DateTime(2024,3,1,0,0,0,DateTimeKind.Utc), UpdatedAt = new DateTime(2024,3,1,0,0,0,DateTimeKind.Utc) },
                new AIRecruiter.API.Models.Employee { Id = empEmployee2Id,  UserId = employee2Id, DepartmentId = deptEngId, EmployeeCode = "EMP005", Designation = "Frontend Developer",Salary=  80000, JoinDate = new DateTime(2024,4,1,0,0,0,DateTimeKind.Utc), EmploymentStatus = "Active", CreatedAt = new DateTime(2024,4,1,0,0,0,DateTimeKind.Utc), UpdatedAt = new DateTime(2024,4,1,0,0,0,DateTimeKind.Utc) },
                new AIRecruiter.API.Models.Employee { Id = empEmployee3Id,  UserId = employee3Id, DepartmentId = deptFinId, EmployeeCode = "EMP006", Designation = "Financial Analyst", Salary=  75000, JoinDate = new DateTime(2024,5,15,0,0,0,DateTimeKind.Utc), EmploymentStatus = "Active", CreatedAt = new DateTime(2024,5,15,0,0,0,DateTimeKind.Utc), UpdatedAt = new DateTime(2024,5,15,0,0,0,DateTimeKind.Utc) }
            );
            db2.SaveChanges();
            Console.WriteLine("[Startup] Seeded employees.");
        }
    }
    catch (Exception ex)
    {
        Console.WriteLine($"[Startup] Demo seed warning: {ex.Message}");
    }
}

app.UseCors();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<AIRecruiter.API.Hubs.InterviewHub>("/hubs/interview");
app.MapHub<AIRecruiter.API.Hubs.HrmsHub>("/hubs/hrms");

app.Run();