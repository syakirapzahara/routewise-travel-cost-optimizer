using RouteWise.Api.Contracts;
using RouteWise.Core.Routing;
using RouteWise.Infrastructure.SeedData;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddCors(options =>
    options.AddDefaultPolicy(p => p.AllowAnyOrigin().AllowAnyHeader().AllowAnyMethod()));

// The graph is built once from seed data and shared. Real feeds replace this later.
builder.Services.AddSingleton(SampleNetwork.Build());
builder.Services.AddSingleton<IJourneyPlanner, CheapestJourneyPlanner>();

var app = builder.Build();
app.UseCors();

app.MapGet("/", () => Results.Ok(new { app = "RouteWise API", status = "ok" }));

app.MapGet("/api/places", (TransportGraph graph) =>
    Results.Ok(graph.Places.Select(p => new
    {
        p.Id,
        p.Name,
        p.City,
        p.Latitude,
        p.Longitude
    })));

// GET /api/journey?from=JKT&to=DPS  → the cheapest journey between two places.
app.MapGet("/api/journey", (string from, string to,
    TransportGraph graph, IJourneyPlanner planner) =>
{
    if (string.IsNullOrWhiteSpace(from) || string.IsNullOrWhiteSpace(to))
        return Results.BadRequest(new { error = "Both 'from' and 'to' are required." });

    if (!graph.HasPlace(from) || !graph.HasPlace(to))
        return Results.NotFound(new { error = "Unknown place id. See /api/places." });

    var journey = planner.FindBest(graph, from, to);
    return journey is null
        ? Results.NotFound(new { error = "No route found between those places." })
        : Results.Ok(JourneyMapper.ToResponse(journey, from, to));
});

app.Run();
