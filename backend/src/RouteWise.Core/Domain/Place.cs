namespace RouteWise.Core.Domain;

/// <summary>
/// A node in the transport graph: a real station, shuttle pool, bus terminal,
/// port, airport, BRT stop, or user-picked exact address.
/// </summary>
public sealed record Place(
    string Id,
    string Name,
    string City,
    double Latitude,
    double Longitude,
    HubType HubType = HubType.TrainStation,
    string? Address = null);
