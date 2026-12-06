namespace RouteWise.Core.Domain;

/// <summary>
/// A way of moving between two places. One journey can chain several of these.
/// </summary>
public enum TransportMode
{
    Walk,
    Bus,
    Train,
    Ferry,
    Flight,
    Ojek
}
