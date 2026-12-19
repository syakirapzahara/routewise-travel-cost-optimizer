using Microsoft.AspNetCore.Mvc;
using RouteWise.Api.Contracts;
using RouteWise.Application.Services;

namespace RouteWise.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class PlacesController : ControllerBase
{
    private readonly IPlaceService _places;

    public PlacesController(IPlaceService places)
    {
        _places = places;
    }

    // GET /api/places
    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<PlaceResponse>>> GetAll(CancellationToken ct)
    {
        var places = await _places.GetAllAsync(ct);
        return Ok(places.Select(PlaceMapper.ToResponse).ToList());
    }
}
