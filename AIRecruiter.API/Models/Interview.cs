namespace AIRecruiter.API.Models;

public class Interview
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid CandidateId { get; set; }
    public Guid ResumeId { get; set; }
    public string Transcript { get; set; } = "[]";
    public string CandidateName { get; set; } = "";
    public string CandidatePhone { get; set; } = "";
    public string CandidateEmail { get; set; } = "";
    public DateTime StartedAt { get; set; } = DateTime.UtcNow;
    public DateTime? EndedAt { get; set; }
    public string? ExtractedJson { get; set; }
}