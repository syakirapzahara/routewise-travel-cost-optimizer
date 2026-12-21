using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// Finds the cheapest journey by total fare using Dijkstra's shortest-path
/// algorithm with fare (in IDR) as edge weight.
/// Respects DataQuality honesty: skips legs whose fare is Unavailable/null
/// instead of falsely treating them as Rp 0.
/// </summary>
public sealed class CheapestJourneyPlanner : IJourneyPlanner
{
    public Journey? FindBest(TransportGraph graph, string fromPlaceId, string toPlaceId)
    {
        ArgumentNullException.ThrowIfNull(graph);

        if (string.IsNullOrWhiteSpace(fromPlaceId) || string.IsNullOrWhiteSpace(toPlaceId))
            return null;

        if (string.Equals(fromPlaceId, toPlaceId, StringComparison.OrdinalIgnoreCase))
            return null;

        if (!graph.HasPlace(fromPlaceId) || !graph.HasPlace(toPlaceId))
            return null;

        var originId = graph.GetPlace(fromPlaceId).Id;
        var destId = graph.GetPlace(toPlaceId).Id;

        var bestCost = new Dictionary<string, decimal>(StringComparer.OrdinalIgnoreCase);
        var arrivedVia = new Dictionary<string, Connection>(StringComparer.OrdinalIgnoreCase);
        var frontier = new PriorityQueue<string, decimal>();

        bestCost[originId] = 0m;
        frontier.Enqueue(originId, 0m);

        while (frontier.TryDequeue(out var current, out var costSoFar))
        {
            if (costSoFar > bestCost.GetValueOrDefault(current, decimal.MaxValue))
                continue;

            if (string.Equals(current, destId, StringComparison.OrdinalIgnoreCase))
                return Reconstruct(arrivedVia, originId, destId);

            foreach (var leg in graph.ConnectionsFrom(current))
            {
                // Honest data rule: never treat an Unavailable / null-fare or corrupt negative leg as valid.
                if (leg.FareQuality == DataQuality.Unavailable || leg.FareRupiah is null || leg.FareRupiah < 0m)
                    continue;

                var newCost = costSoFar + leg.FareRupiah.Value;
                if (newCost < bestCost.GetValueOrDefault(leg.ToPlaceId, decimal.MaxValue))
                {
                    bestCost[leg.ToPlaceId] = newCost;
                    arrivedVia[leg.ToPlaceId] = leg;
                    frontier.Enqueue(leg.ToPlaceId, newCost);
                }
            }
        }

        return null;
    }

    private static Journey Reconstruct(
        IReadOnlyDictionary<string, Connection> arrivedVia,
        string fromPlaceId,
        string toPlaceId)
    {
        var legs = new List<Connection>();
        var cursor = toPlaceId;

        while (!string.Equals(cursor, fromPlaceId, StringComparison.OrdinalIgnoreCase))
        {
            var leg = arrivedVia[cursor];
            legs.Add(leg);
            cursor = leg.FromPlaceId;
        }

        legs.Reverse();
        return new Journey(legs, "cheapest", "Termurah");
    }
}
