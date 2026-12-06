using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// Finds the cheapest journey by total fare, using Dijkstra's shortest-path
/// algorithm with fare (in Rupiah) as the edge weight.
///
/// This is deliberately a single-criterion version. The multi-criteria
/// (Pareto-optimal cost/time) planner is a later step; keeping this one
/// simple makes the algorithm easy to explain and test.
/// </summary>
public sealed class CheapestJourneyPlanner : IJourneyPlanner
{
    public Journey? FindBest(TransportGraph graph, string fromPlaceId, string toPlaceId)
    {
        ArgumentNullException.ThrowIfNull(graph);

        if (!graph.HasPlace(fromPlaceId) || !graph.HasPlace(toPlaceId))
            return null;

        // Best known total fare to reach each place.
        var bestCost = new Dictionary<string, decimal>();
        // The connection we arrived on, to rebuild the path afterwards.
        var arrivedVia = new Dictionary<string, Connection>();

        // Priority queue ordered by total fare so far (min-heap).
        var frontier = new PriorityQueue<string, decimal>();

        bestCost[fromPlaceId] = 0m;
        frontier.Enqueue(fromPlaceId, 0m);

        while (frontier.TryDequeue(out var current, out var costSoFar))
        {
            // A stale, worse entry for this node — skip it.
            if (costSoFar > bestCost.GetValueOrDefault(current, decimal.MaxValue))
                continue;

            if (current == toPlaceId)
                return Reconstruct(arrivedVia, fromPlaceId, toPlaceId);

            foreach (var leg in graph.ConnectionsFrom(current))
            {
                var newCost = costSoFar + leg.FareRupiah;
                if (newCost < bestCost.GetValueOrDefault(leg.ToPlaceId, decimal.MaxValue))
                {
                    bestCost[leg.ToPlaceId] = newCost;
                    arrivedVia[leg.ToPlaceId] = leg;
                    frontier.Enqueue(leg.ToPlaceId, newCost);
                }
            }
        }

        return null; // No path.
    }

    private static Journey Reconstruct(
        IReadOnlyDictionary<string, Connection> arrivedVia,
        string fromPlaceId,
        string toPlaceId)
    {
        var legs = new List<Connection>();
        var cursor = toPlaceId;

        while (cursor != fromPlaceId)
        {
            var leg = arrivedVia[cursor];
            legs.Add(leg);
            cursor = leg.FromPlaceId;
        }

        legs.Reverse();
        return new Journey(legs);
    }
}
