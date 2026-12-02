using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using WebApi.Data;

namespace WebApi.Helpers;

[AttributeUsage(AttributeTargets.Class)]
public sealed class DemoBearerAttribute : Attribute, IAuthorizationFilter
{
    public void OnAuthorization(AuthorizationFilterContext context)
    {
        if (context.HttpContext.Request.Headers.Authorization != "Bearer tasks-demo-token")
            context.Result = new UnauthorizedObjectResult(new ApiError("unauthorized", "Bearer token is required"));
    }
}
