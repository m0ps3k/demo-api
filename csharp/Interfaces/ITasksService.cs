using WebApi.Data;

namespace WebApi.Interfaces;

public interface ITasksService
{
    IReadOnlyList<DemoTask> List(string? status);
    DemoTask? Find(int id);
    DemoTask Create(string title, string status);
}
