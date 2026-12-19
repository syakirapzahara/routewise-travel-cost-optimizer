using RouteWise.Core.Domain;

namespace RouteWise.Api.Contracts;

public sealed record PlaceResponse(
    string Id,
    string Name,
    string City,
    string? Address,
    string HubType,
    double Latitude,
    double Longitude);

public static class PlaceMapper
{
    public static PlaceResponse ToResponse(Place place) =>
        new(
            place.Id,
            place.Name,
            place.City,
            place.Address,
            place.HubType.ToString(),
            place.Latitude,
            place.Longitude);
}
