namespace AIRecruiter.API.Models;

public class User
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Email { get; set; } = "";
    public string PasswordHash { get; set; } = "";
    public string Role { get; set; } = "Candidate";
    public string Name { get; set; } = "";
    public string Phone { get; set; } = "";
}