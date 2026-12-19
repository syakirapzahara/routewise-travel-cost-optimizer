using RouteWise.Api.Middleware;
using RouteWise.Application;
using RouteWise.Infrastructure;
using RouteWise.Infrastructure.Persistence;
using RouteWise.Infrastructure.Persistence.SeedData;

var builder = WebApplication.CreateBuilder(args);

// --- HTTP API, RFC 7807 ProblemDetails, Health Checks, CORS ---
builder.Services.AddControllers();
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<GlobalExceptionHandler>();
builder.Services.AddHealthChecks();

builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy =>
        policy.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

// --- Clean Architecture Composition Root ---
builder.Services.AddApplication();
builder.Services.AddInfrastructure(builder.Configuration);

var app = builder.Build();

// Ensure & seed SQL Server on startup in Development
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<RouteWiseDbContext>();
    await DatabaseSeeder.SeedAsync(db);
}

app.UseExceptionHandler();
app.UseCors();

app.MapHealthChecks("/health");
app.MapGet("/", () => Results.Ok(new
{
    app = "RouteWise API",
    version = "2.0",
    status = "ok",
    endpoints = new[] { "/health", "/api/places", "/api/journeys/cheapest", "/api/journeys/plan" }
}));
app.MapControllers();

app.Run();
