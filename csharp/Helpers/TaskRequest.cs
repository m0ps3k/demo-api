using System.Text;
using System.Text.Json;

namespace WebApi.Helpers;

public static class TaskRequest
{
    public static bool IsStatus(string? status) => status is "open" or "done";

    public static bool TryRead(JsonElement payload, out string title, out string status)
    {
        title = "";
        status = "open";
        if (payload.ValueKind != JsonValueKind.Object || !payload.TryGetProperty("title", out var value) ||
            value.ValueKind != JsonValueKind.String)
            return false;

        title = value.GetString()!.Trim();
        if (title.EnumerateRunes().Count() is < 1 or > 120)
            return false;

        if (!payload.TryGetProperty("status", out var field))
            return true;

        if (field.ValueKind != JsonValueKind.String)
            return false;

        status = field.GetString()!;
        return IsStatus(status);
    }
}
