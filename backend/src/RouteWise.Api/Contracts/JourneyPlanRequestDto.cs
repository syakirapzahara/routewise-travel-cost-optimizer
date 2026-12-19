using RouteWise.Application.Models;
using RouteWise.Core.Domain;

namespace RouteWise.Api.Contracts;

public sealed record LocationEndpointDto(
    string? PlaceId,
    string? Name,
    string? Address,
    double? Latitude,
    double? Longitude);

public sealed record JourneyPlanRequestDto(
    LocationEndpointDto Origin,
    LocationEndpointDto Destination,
    IReadOnlyList<string>? AllowedModes = null,
    int MaxResults = 5)
{
    public JourneyPlanRequest ToApplicationRequest()
    {
        HashSet<TransportMode>? modes = null;
        if (AllowedModes is { Count: > 0 })
        {
            modes = new HashSet<TransportMode>();
            foreach (var raw in AllowedModes)
            {
                if (Enum.TryParse<TransportMode>(raw, ignoreCase: true, out var parsed))
                    modes.Add(parsed);
            }
        }

        return new JourneyPlanRequest(
            new LocationEndpoint(Origin.PlaceId, Origin.Name, Origin.Address, Origin.Latitude, Origin.Longitude),
            new LocationEndpoint(Destination.PlaceId, Destination.Name, Destination.Address, Destination.Latitude, Destination.Longitude),
            modes,
            Math.Clamp(MaxResults, 1, 8));
    }
}
