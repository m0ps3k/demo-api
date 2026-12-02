using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using WebApi.Data;
using WebApi.Helpers;
using WebApi.Interfaces;

namespace WebApi.Controllers;

[ApiController]
[Route("tasks")]
[DemoBearer]
public sealed class TasksController(ITasksService tasks) : ControllerBase
{
    [HttpGet]
    public IActionResult List()
    {
        var status = Request.Query["status"].FirstOrDefault();
        if (status is not null && !TaskRequest.IsStatus(status))
            return BadRequest(new ApiError("validation", "Invalid status"));

        return Ok(tasks.List(status));
    }

    [HttpGet("{id}")]
    public IActionResult Find(string id)
    {
        if (!id.All(char.IsAsciiDigit) || !int.TryParse(id, out var number) || number < 1)
            return BadRequest(new ApiError("validation", "Invalid id"));

        var task = tasks.Find(number);
        if (task is null)
            return NotFound(new ApiError("not_found", "Task not found"));

        return Ok(task);
    }

    [HttpPost]
    public async Task<IActionResult> Create(CancellationToken cancellationToken)
    {
        var invalidTask = new ApiError(
            "validation", "Expected title (1–120 characters) and optional status (open or done)");

        try
        {
            using var document = await JsonDocument.ParseAsync(Request.Body, cancellationToken: cancellationToken);
            if (!TaskRequest.TryRead(document.RootElement, out var title, out var status))
                return BadRequest(invalidTask);

            var task = tasks.Create(title, status);
            return Created($"/tasks/{task.Id}", task);
        }
        catch (JsonException)
        {
            return BadRequest(invalidTask);
        }
    }
}
