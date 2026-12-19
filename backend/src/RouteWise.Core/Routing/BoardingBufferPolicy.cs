using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// Realistic waiting and boarding buffer times per transport mode.
/// Applied when boarding a new vehicle/service (not during continuous same-system rides).
/// </summary>
public static class BoardingBufferPolicy
{
    public static int GetBufferMinutes(TransportMode mode) => mode switch
    {
        TransportMode.Walk => 0,
        TransportMode.Ojek => 4,
        TransportMode.MRT => 5,
        TransportMode.LRT => 6,
        TransportMode.TransJakarta => 6,
        TransportMode.KRL => 7,
        TransportMode.Shuttle => 15,
        TransportMode.Bus => 15,
        TransportMode.Train => 20,
        TransportMode.Whoosh => 20,
        TransportMode.Ferry => 25,
        TransportMode.Flight => 75,
        _ => 10
    };
}
