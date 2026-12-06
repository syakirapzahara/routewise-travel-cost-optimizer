using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// Finds journeys between two places. Implementations differ by what they
/// optimise for (cheapest, fastest, balanced).
/// </summary>
public interface IJourneyPlanner
{
    /// <summary>
    /// The single best journey from <paramref name="fromPlaceId"/> to
    /// <paramref name="toPlaceId"/>, or <c>null</c> if none exists.
    /// </summary>
    Journey? FindBest(TransportGraph graph, string fromPlaceId, string toPlaceId);
}
