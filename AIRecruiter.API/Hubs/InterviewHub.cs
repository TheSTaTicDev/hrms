using AIRecruiter.API.Data;
using AIRecruiter.API.Models;
using AIRecruiter.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;
using System.Security.Claims;
using System.Text;
using System.Text.Json;

namespace AIRecruiter.API.Hubs;

[Authorize]
public class InterviewHub : Hub
{
    private static readonly ConcurrentDictionary<string, List<byte[]>> _audioChunks = new();
    private static readonly ConcurrentDictionary<string, List<object>> _chatHistory = new();
    private static readonly ConcurrentDictionary<string, int> _questionCount = new();

    private readonly OllamaService _ollama;
    private readonly IHttpClientFactory _httpClientFactory;
    private readonly IConfiguration _config;
    private readonly IServiceScopeFactory _scopeFactory;

    public InterviewHub(OllamaService ollama, IHttpClientFactory httpClientFactory, IConfiguration config, IServiceScopeFactory scopeFactory)
    {
        _ollama = ollama;
        _httpClientFactory = httpClientFactory;
        _config = config;
        _scopeFactory = scopeFactory;
    }

    public override Task OnConnectedAsync()
    {
        var connId = Context.ConnectionId;
        _audioChunks[connId] = new List<byte[]>();
        _chatHistory[connId] = new List<object>();
        _questionCount[connId] = 0;
        Console.WriteLine($"[SignalR] Client connected: {connId}");
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        var connId = Context.ConnectionId;
        _audioChunks.TryRemove(connId, out _);
        _chatHistory.TryRemove(connId, out _);
        _questionCount.TryRemove(connId, out _);
        Console.WriteLine($"[SignalR] Client disconnected: {connId}");
        return base.OnDisconnectedAsync(exception);
    }

    public async Task SendAudioChunk(int[] chunk)
    {
        Console.WriteLine($"Received chunk: {chunk?.Length ?? 0}");

        var bytes = chunk != null && chunk.Length > 0
            ? chunk.Select(x => (byte)x).ToArray()
            : Array.Empty<byte>();

        var connId = Context.ConnectionId;
        _audioChunks.TryGetValue(connId, out var chunks);

        if (bytes.Length > 0)
        {
            chunks?.Add(bytes);
        }
        else
        {
            await ProcessUtteranceAsync(connId);
            _audioChunks[connId] = new List<byte[]>();
        }
    }

    public async Task BeginInterview()
    {
        var connectionId = Context.ConnectionId;
        var initialGreeting = "Hello! I'm your AI interviewer. Let's begin. Could you please introduce yourself and tell me a bit about your background?";
        
        _chatHistory[connectionId].Add(new { role = "assistant", content = initialGreeting });
        _questionCount[connectionId] = 1;

        try 
        {
            var pythonBase = _config["PythonApi:BaseUrl"] ?? "http://localhost:8000";
            var http = _httpClientFactory.CreateClient();
            var synthRequest = JsonSerializer.Serialize(new { text = initialGreeting });
            var synthContent = new StringContent(synthRequest, Encoding.UTF8, "application/json");
            var synthResp = await http.PostAsync($"{pythonBase}/synthesize", synthContent);
            var audioBytes = await synthResp.Content.ReadAsByteArrayAsync();
            Console.WriteLine($"[SignalR] Sending initial TTS audio: {audioBytes.Length} bytes");

            await Clients.Caller.SendAsync(
                "ReceiveAudioChunk",
                Convert.ToBase64String(audioBytes)
            );
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SignalR] BeginInterview error: {ex.Message}");
        }
    }

    private async Task ProcessUtteranceAsync(string connectionId)
    {
        try
        {
            if (!_audioChunks.TryGetValue(connectionId, out var chunks) || chunks.Count == 0)
                return;

            var allBytes = chunks.SelectMany(c => c).ToArray();
            Console.WriteLine($"[SignalR] Processing {allBytes.Length} bytes of audio");

            var pythonBase = _config["PythonApi:BaseUrl"] ?? "http://localhost:8000";
            var http = _httpClientFactory.CreateClient();

            string transcribedText;
            using (var form = new MultipartFormDataContent())
            {
                form.Add(
                    new ByteArrayContent(allBytes),
                    "audio_file",
                    "audio.webm"
                );
                var resp = await http.PostAsync($"{pythonBase}/transcribe", form);
                var body = await resp.Content.ReadAsStringAsync();
                var result = JsonSerializer.Deserialize<Dictionary<string, string>>(body);
                transcribedText = result?.GetValueOrDefault("text", "") ?? "";
            }
            Console.WriteLine($"[SignalR] Transcription: {transcribedText}");

            if (string.IsNullOrWhiteSpace(transcribedText)) return;

            _chatHistory[connectionId].Add(new { role = "user", content = transcribedText });

            var httpCtx = Context.GetHttpContext();
            var summary = httpCtx?.Request.Query["summary"].ToString() ?? "";
            var questionCount = _questionCount.GetValueOrDefault(connectionId, 0);

            var systemPrompt = $"""
You are a professional technical interviewer. Rules:
(1) Ask exactly ONE question per turn.
(2) Keep questions under 2 sentences.
(3) Do not write code.
(4) Do not repeat a question already asked.
(5) If {questionCount} questions have been asked (5 or more), do NOT ask another question. Say a polite goodbye and end the interview.
The candidate's summary: {summary}
""";

            var responseText = await _ollama.GenerateInterviewResponseAsync(systemPrompt, _chatHistory[connectionId]);
            _questionCount[connectionId] = questionCount + 1;
            Console.WriteLine($"[SignalR] Ollama response: {responseText}");
            _chatHistory[connectionId].Add(new { role = "assistant", content = responseText });

            var synthRequest = JsonSerializer.Serialize(new { text = responseText });
            var synthContent = new StringContent(synthRequest, Encoding.UTF8, "application/json");
            var synthResp = await http.PostAsync($"{pythonBase}/synthesize", synthContent);
            var audioBytes = await synthResp.Content.ReadAsByteArrayAsync();
            Console.WriteLine($"[SignalR] Sending TTS audio: {audioBytes.Length} bytes");

            await Clients.Caller.SendAsync(
                "ReceiveAudioChunk",
                Convert.ToBase64String(audioBytes)
            );

            if (_questionCount[connectionId] >= 6)
            {
                var transcriptJson = JsonSerializer.Serialize(_chatHistory[connectionId]);
                await Clients.Caller.SendAsync("InterviewEnded", transcriptJson);
                await SaveInterviewAsync(connectionId, transcriptJson, httpCtx);
            }
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SignalR] ProcessUtteranceAsync error: {ex.Message}");
        }
    }

    private async Task SaveInterviewAsync(string connectionId, string transcriptJson, Microsoft.AspNetCore.Http.HttpContext? httpCtx)
    {
        try
        {
            var userIdStr = Context.UserIdentifier
                ?? Context.User?.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            if (userIdStr == null) return;

            var candidateName = httpCtx?.Request.Query["candidateName"].ToString() ?? "";
            var candidatePhone = httpCtx?.Request.Query["candidatePhone"].ToString() ?? "";
            var candidateEmail = httpCtx?.Request.Query["candidateEmail"].ToString() ?? "";

            using var scope = _scopeFactory.CreateScope();
            var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();

            var userId = Guid.Parse(userIdStr);
            var user = await db.Users.FindAsync(userId);
            if (user != null)
            {
                if (string.IsNullOrWhiteSpace(candidateName)) candidateName = user.Name;
                if (string.IsNullOrWhiteSpace(candidateEmail)) candidateEmail = user.Email;
                if (string.IsNullOrWhiteSpace(candidatePhone)) candidatePhone = user.Phone;
            }

            var interview = new Interview
            {
                CandidateId = userId,
                ResumeId = Guid.Empty,
                Transcript = transcriptJson,
                CandidateName = candidateName,
                CandidatePhone = candidatePhone,
                CandidateEmail = candidateEmail,
                EndedAt = DateTime.UtcNow
            };

            db.Interviews.Add(interview);
            await db.SaveChangesAsync();
            Console.WriteLine($"[SignalR] Interview saved: {interview.Id}");
        }
        catch (Exception ex)
        {
            Console.WriteLine($"[SignalR] SaveInterviewAsync error: {ex.Message}");
        }
    }
}