namespace AIRecruiter.API.Models;

public class Resume
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UploadedBy { get; set; }
    public string RawText { get; set; } = "";
    public string ExtractedJson { get; set; } = "{}";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}