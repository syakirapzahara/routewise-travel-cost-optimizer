using Microsoft.AspNetCore.Mvc;
using RouteWise.Api.Contracts;
using RouteWise.Application;

namespace RouteWise.Api.Controllers;

/// <summary>
/// Plans journeys between two places. For now it returns the cheapest route;
/// fastest / balanced are added when the multi-criteria planner lands.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class JourneysController : ControllerBase
{
    private readonly IJourneyService _journeys;

    public JourneysController(IJourneyService journeys)
    {
        _journeys = journeys;
    }

    // GET /api/journeys/cheapest?from=JKT&to=DPS
    [HttpGet("cheapest")]
    public async Task<IActionResult> GetCheapest(
        [FromQuery] string from,
        [FromQuery] string to,
        CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(from) || string.IsNullOrWhiteSpace(to))
            return BadRequest(new { error = "Both 'from' and 'to' are required." });

        var journey = await _journeys.FindCheapestAsync(from, to, ct);

        return journey is null
            ? NotFound(new { error = "No route found between those places." })
            : Ok(JourneyMapper.ToResponse(journey, from, to));
    }
}
