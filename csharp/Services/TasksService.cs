using System.Text.Json;
using WebApi.Data;
using WebApi.Interfaces;

namespace WebApi.Services;

public sealed class TasksService : ITasksService
{
    private readonly object gate = new();
    private readonly List<DemoTask> tasks = JsonSerializer.Deserialize<List<DemoTask>>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "fixtures.json")), JsonSerializerOptions.Web)
        ?? throw new InvalidDataException("Expected a list of tasks in fixtures.json.");

    public IReadOnlyList<DemoTask> List(string? status)
    {
        lock (gate)
        {
            return tasks.Where(task => status is null || task.Status == status).ToArray();
        }
    }

    public DemoTask? Find(int id)
    {
        lock (gate)
        {
            return tasks.Find(task => task.Id == id);
        }
    }

    public DemoTask Create(string title, string status)
    {
        lock (gate)
        {
            var task = new DemoTask(tasks[^1].Id + 1, title, status);
            tasks.Add(task);
            return task;
        }
    }
}
