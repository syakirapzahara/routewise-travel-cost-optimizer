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
        ValidateEndpoint(Origin, "origin");
        ValidateEndpoint(Destination, "destination");

        HashSet<TransportMode>? modes = null;
        if (AllowedModes is { Count: > 0 })
        {
            modes = new HashSet<TransportMode>();
            foreach (var raw in AllowedModes)
            {
                if (!Enum.TryParse<TransportMode>(raw, ignoreCase: true, out var parsed))
                    throw new ArgumentException($"Unknown transport mode: '{raw}'.", nameof(AllowedModes));

                modes.Add(parsed);
            }
        }

        return new JourneyPlanRequest(
            new LocationEndpoint(Origin.PlaceId, Origin.Name, Origin.Address, Origin.Latitude, Origin.Longitude),
            new LocationEndpoint(Destination.PlaceId, Destination.Name, Destination.Address, Destination.Latitude, Destination.Longitude),
            modes,
            Math.Clamp(MaxResults, 1, 8));
    }

    private static void ValidateEndpoint(LocationEndpointDto endpoint, string paramName)
    {
        if (!string.IsNullOrWhiteSpace(endpoint.PlaceId))
            return;

        if (!endpoint.Latitude.HasValue || !endpoint.Longitude.HasValue)
            throw new ArgumentException($"'{paramName}' requires either placeId or latitude/longitude.", paramName);

        var lat = endpoint.Latitude.Value;
        var lon = endpoint.Longitude.Value;
        if (!double.IsFinite(lat) || lat is < -90.0 or > 90.0)
            throw new ArgumentException($"'{paramName}.latitude' must be between -90 and 90.", paramName);

        if (!double.IsFinite(lon) || lon is < -180.0 or > 180.0)
            throw new ArgumentException($"'{paramName}.longitude' must be between -180 and 180.", paramName);
    }
}
