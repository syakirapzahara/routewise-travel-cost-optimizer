using Microsoft.AspNetCore.Mvc;
using RouteWise.Api.Contracts;
using RouteWise.Application.Services;

namespace RouteWise.Api.Controllers;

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

        if (string.Equals(from, to, StringComparison.OrdinalIgnoreCase))
            return BadRequest(new { error = "'from' and 'to' must be different places." });

        var journey = await _journeys.FindCheapestAsync(from, to, ct);

        return journey is null
            ? NotFound(new { error = "No route found between those places." })
            : Ok(JourneyMapper.ToResponse(journey, from, to));
    }

    // POST /api/journeys/plan (Multi-criteria Pareto + Exact Location Door-to-Door)
    [HttpPost("plan")]
    public async Task<ActionResult<JourneyPlanResponse>> PlanDoorToDoor(
        [FromBody] JourneyPlanRequestDto requestDto,
        CancellationToken ct)
    {
        if (requestDto?.Origin is null || requestDto.Destination is null)
            return BadRequest(new { error = "Both 'origin' and 'destination' are required." });

        var result = await _journeys.PlanDoorToDoorAsync(requestDto.ToApplicationRequest(), ct);
        if (result is null)
            return BadRequest(new { error = "Unable to resolve origin or destination." });

        return Ok(JourneyMapper.ToPlanResponse(result));
    }
}
