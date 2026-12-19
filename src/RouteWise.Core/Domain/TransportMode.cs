namespace RouteWise.Core.Domain;

/// <summary>
/// A way of moving between two places. One door-to-door journey can chain
/// urban transit, intercity transport, and first/last-mile access modes.
/// </summary>
public enum TransportMode
{
    Walk,
    Ojek,
    TransJakarta,
    MRT,
    KRL,
    LRT,
    Shuttle,
    Bus,
    Train,
    Whoosh,
    Ferry,
    Flight
}
