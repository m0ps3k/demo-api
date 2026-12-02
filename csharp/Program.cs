using WebApi.Interfaces;
using WebApi.Services;

var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    ContentRootPath = AppContext.BaseDirectory
});

var urls = builder.Configuration["ASPNETCORE_URLS"] ?? builder.Configuration["Urls"]!;
builder.WebHost.UseUrls(urls);

var allowedOrigin = builder.Configuration["DEMO_ALLOWED_ORIGIN"]
    ?? builder.Configuration["DemoApi:AllowedOrigin"]!;

builder.Services.AddControllers();
builder.Services.AddSingleton<ITasksService, TasksService>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy => policy
    .WithOrigins(allowedOrigin)
    .WithMethods("GET", "POST")
    .WithHeaders("Authorization", "Content-Type")
    .WithExposedHeaders("Location")));

var app = builder.Build();

app.UseRouting();
app.UseCors();
app.MapControllers();

app.Run();
