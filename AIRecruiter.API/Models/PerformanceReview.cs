namespace AIRecruiter.API.Models;

public class PerformanceReview
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid EmployeeId { get; set; }
    public Guid ReviewerId { get; set; }
    public string ReviewPeriod { get; set; } = "";
    public int Rating { get; set; } = 3;
    public string Comments { get; set; } = "";
    public string Goals { get; set; } = "";
    public string Strengths { get; set; } = "";
    public string Improvements { get; set; } = "";
    public string Status { get; set; } = "Draft";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? SubmittedAt { get; set; }
}