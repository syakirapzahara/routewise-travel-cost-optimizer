using Microsoft.EntityFrameworkCore;
using RouteWise.Application;
using RouteWise.Core.Routing;
using RouteWise.Infrastructure.Persistence;
using RouteWise.Infrastructure.Repositories;
using RouteWise.Infrastructure.SeedData;

var builder = WebApplication.CreateBuilder(args);

// --- MVC controllers (the API surface) ---
builder.Services.AddControllers();

builder.Services.AddCors(options =>
    options.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

// --- Database (SQL Server via EF Core) ---
var connectionString = builder.Configuration.GetConnectionString("RouteWise")
    ?? "Server=(localdb)\\MSSQLLocalDB;Database=RouteWise;Trusted_Connection=True;TrustServerCertificate=True;";
builder.Services.AddDbContext<RouteWiseDbContext>(options =>
    options.UseSqlServer(connectionString));

// --- Dependency injection: repository, planner, service ---
builder.Services.AddScoped<ITransportGraphRepository, TransportGraphRepository>();
builder.Services.AddSingleton<IJourneyPlanner, CheapestJourneyPlanner>();
builder.Services.AddScoped<IJourneyService, JourneyService>();

var app = builder.Build();

// Create + seed the database on startup (dev convenience).
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<RouteWiseDbContext>();
    await DatabaseSeeder.SeedAsync(db);
}

app.UseCors();

app.MapGet("/", () => Results.Ok(new { app = "RouteWise API", status = "ok" }));
app.MapControllers();

app.Run();
