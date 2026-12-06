namespace RouteWise.Core.Domain;

/// <summary>
/// A node in the transport graph: a station, port, airport, stop, or address.
/// </summary>
public sealed record Place(
    string Id,
    string Name,
    string City,
    double Latitude,
    double Longitude);
