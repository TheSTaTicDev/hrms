using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace AIRecruiter.API.Hubs;

[Authorize]
public class HrmsHub : Hub
{
    public override Task OnConnectedAsync()
    {
        Console.WriteLine($"[SignalR-HRMS] Client connected: {Context.ConnectionId}");
        return base.OnConnectedAsync();
    }

    public override Task OnDisconnectedAsync(Exception? exception)
    {
        Console.WriteLine($"[SignalR-HRMS] Client disconnected: {Context.ConnectionId}");
        return base.OnDisconnectedAsync(exception);
    }
}