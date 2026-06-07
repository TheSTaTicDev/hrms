using AIRecruiter.API.DTOs;
using System.Text;
using System.Text.Json;

namespace AIRecruiter.API.Services;

public class OllamaService
{
    private readonly HttpClient _http;
    private readonly string _baseUrl;

    public OllamaService(HttpClient http, IConfiguration config)
    {
        _http = http;
        _baseUrl = config["Ollama:BaseUrl"] ?? "http://localhost:11434";
    }

    public async Task<ResumeExtraction> ExtractResumeAsync(string rawText)
    {
        try
        {
            var prompt = BuildResumePrompt(rawText);
            var body = new
            {
                model = "qwen2.5:3b",
                stream = false,
                format = "json",
                prompt = prompt
            };

            var json = JsonSerializer.Serialize(body);
            var content = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await _http.PostAsync($"{_baseUrl}/api/generate", content);
            var responseBody = await response.Content.ReadAsStringAsync();

            var result = JsonSerializer.Deserialize<OllamaGenerateResponse>(responseBody);
            if (result?.response == null) return new ResumeExtraction();

            var cleanJson = result.response
                .Replace("```json", "")
                .Replace("```", "")
                .Trim();

            return JsonSerializer.Deserialize<ResumeExtraction>(cleanJson) ?? new ResumeExtraction();
        }
        catch (Exception ex)
        {
            Console.WriteLine($"OllamaService.ExtractResumeAsync error: {ex.Message}");
            return new ResumeExtraction();
        }
    }

    public async Task<string> GenerateInterviewResponseAsync(string systemPrompt, List<object> chatHistory)
    {
        try
        {
            var sb = new StringBuilder();
            sb.AppendLine(systemPrompt);
            sb.AppendLine();
            foreach (var msg in chatHistory)
            {
                var msgJson = JsonSerializer.Serialize(msg);
                var msgObj = JsonSerializer.Deserialize<Dictionary<string, string>>(msgJson);
                if (msgObj != null && msgObj.TryGetValue("role", out var role) && msgObj.TryGetValue("content", out var content))
                {
                    sb.AppendLine($"{role.ToUpper()}: {content}");
                }
            }
            sb.AppendLine("ASSISTANT:");

            var body = new
            {
                model = "qwen2.5:3b",
                stream = false,
                prompt = sb.ToString()
            };

            var json = JsonSerializer.Serialize(body);
            var reqContent = new StringContent(json, Encoding.UTF8, "application/json");
            var response = await _http.PostAsync($"{_baseUrl}/api/generate", reqContent);
            var responseBody = await response.Content.ReadAsStringAsync();

            var result = JsonSerializer.Deserialize<OllamaGenerateResponse>(responseBody);
            return result?.response?.Trim() ?? "Could you please elaborate on that?";
        }
        catch (Exception ex)
        {
            Console.WriteLine($"OllamaService.GenerateInterviewResponseAsync error: {ex.Message}");
            return "That's an interesting point. Could you tell me more?";
        }
    }

    private static string BuildResumePrompt(string rawText)
    {
        var schema = "{\"name\":\"\",\"email\":\"\",\"phone\":\"\",\"skills\":[],\"years_experience\":0,\"education\":\"\",\"red_flags\":[],\"summary\":\"\"}";
        var ex1 = "{\"name\":\"John Smith\",\"email\":\"john@gmail.com\",\"phone\":\"+1-555-123-4567\",\"skills\":[\"Python\",\"GCP\",\"Docker\"],\"years_experience\":5,\"education\":\"MS Computer Science, MIT\",\"red_flags\":[],\"summary\":\"Experienced Python developer with 5 years at Google.\"}";
        var ex2 = "{\"name\":\"Jane Doe\",\"email\":\"\",\"phone\":\"\",\"skills\":[\"React\",\"JavaScript\"],\"years_experience\":2,\"education\":\"Some college\",\"red_flags\":[\"Frequent job changes\",\"Incomplete education\"],\"summary\":\"Frontend developer with 2 years of React experience.\"}";

        return
            "You are a resume parser. Return ONLY valid JSON matching exactly this schema:\n" +
            schema + "\n" +
            "No explanation, no markdown, no extra fields.\n\n" +
            "Example 1:\n" +
            "Resume: John Smith, 5 years Python dev at Google. Email: john@gmail.com. Phone: +1-555-123-4567. Skills: Python, GCP, Docker. MS Computer Science from MIT.\n" +
            "Output: " + ex1 + "\n\n" +
            "Example 2:\n" +
            "Resume: Jane Doe. No contact info provided. React developer for 2 years. Has 3 job changes in 1 year. Some college but did not finish.\n" +
            "Output: " + ex2 + "\n\n" +
            "Now parse the following resume:\n" +
            rawText;
    }
}

internal class OllamaGenerateResponse
{
    public string? response { get; set; }
}