using RouteWise.Core.Domain;

namespace RouteWise.Application.Models;

public sealed record LocationEndpoint(
    string? PlaceId,
    string? Name,
    string? Address,
    double? Latitude,
    double? Longitude)
{
    public bool IsCustomCoordinate =>
        string.IsNullOrWhiteSpace(PlaceId) && Latitude.HasValue && Longitude.HasValue;
}

public sealed record JourneyPlanRequest(
    LocationEndpoint Origin,
    LocationEndpoint Destination,
    IReadOnlySet<TransportMode>? AllowedModes = null,
    int MaxResults = 5);

public sealed record JourneyPlanResult(
    Place Origin,
    Place Destination,
    IReadOnlyList<Journey> Journeys,
    bool UsedLiveRoadRouter);
