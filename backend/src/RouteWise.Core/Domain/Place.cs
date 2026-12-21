namespace RouteWise.Core.Domain;

/// <summary>
/// A node in the transport graph: a real station, shuttle pool, bus terminal,
/// port, airport, BRT stop, or user-picked exact address.
/// HubType is intentionally required so no place is silently misclassified.
/// </summary>
public sealed record Place(
    string Id,
    string Name,
    string City,
    double Latitude,
    double Longitude,
    HubType HubType,
    string? Address = null);
