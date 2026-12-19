using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// Single-criterion journey planner contract (e.g. cheapest Dijkstra).
/// </summary>
public interface IJourneyPlanner
{
    Journey? FindBest(TransportGraph graph, string fromPlaceId, string toPlaceId);
}

/// <summary>
/// Multi-criteria Pareto-optimal planner contract supporting optional mode filtering
/// and per-request virtual origin/destination access connections.
/// </summary>
public interface IParetoJourneyPlanner
{
    IReadOnlyList<Journey> FindParetoRoutes(
        TransportGraph graph,
        string fromPlaceId,
        string toPlaceId,
        IReadOnlySet<TransportMode>? allowedModes = null,
        IReadOnlyList<Place>? virtualPlaces = null,
        IReadOnlyList<Connection>? virtualConnections = null,
        int maxResults = 5);
}
