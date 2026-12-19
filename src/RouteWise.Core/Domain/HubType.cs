namespace RouteWise.Core.Domain;

/// <summary>
/// Physical transit facility category for a node in the transport graph.
/// Enforces realistic hub-to-mode semantics (e.g. Shuttles at ShuttlePools,
/// Flights at Airports, MRT at MrtStations).
/// </summary>
public enum HubType
{
    ExactLocation,
    ShuttlePool,
    BusTerminal,
    TrainStation,
    HighSpeedRail,
    MrtStation,
    KrlStation,
    LrtStation,
    TransJakartaStop,
    Airport,
    FerryPort
}
