using Microsoft.AspNetCore.Mvc;
using RouteWise.Application;

namespace RouteWise.Api.Controllers;

/// <summary>
/// Returns the places (stations, ports, airports) the user can pick as an
/// origin or destination, and that the map draws as markers.
/// </summary>
[ApiController]
[Route("api/[controller]")]
public class PlacesController : ControllerBase
{
    private readonly IJourneyService _journeys;

    public PlacesController(IJourneyService journeys)
    {
        _journeys = journeys;
    }

    // GET /api/places
    [HttpGet]
    public async Task<IActionResult> GetAll(CancellationToken ct)
    {
        var places = await _journeys.GetPlacesAsync(ct);
        return Ok(places.Select(p => new
        {
            p.Id,
            p.Name,
            p.City,
            p.Latitude,
            p.Longitude
        }));
    }
}
