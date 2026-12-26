using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// Multi-criteria Pareto-optimal shortest-path planner over (Fare, TotalDuration, Transfers).
///
/// Production transit rules enforced:
/// - Integrated fare-system continuity (e.g. TransJakarta flat Rp 3.500 across corridors,
///   Commuter Line Bandung Raya / KRL Jogja-Solo flat fares, continuous MRT rides).
/// - Continuous same-system leg consolidation (preserving intermediate via-stops for map rendering).
/// - Realistic per-mode boarding/transfer buffers (via <see cref="BoardingBufferPolicy"/>).
/// - Geographic detour ceiling & anti-backtracking guard (prevents absurd reverse-direction routing).
/// - Disallows unrealistic access chaining (Ojek/Walk -> Ojek/Walk).
/// - Thread-safe overlay of per-request virtual exact-location origin/destination nodes.
/// </summary>
public sealed class ParetoJourneyPlanner : IParetoJourneyPlanner
{
    private const int MaxRawHops = 8;
    private const int MaxIterations = 10000;

    private sealed record SearchLabel(
        string NodeId,
        string? FareSystem,
        decimal Cost,
        int InVehicleMinutes,
        int BufferMinutes,
        int Transfers,
        double TraveledKm,
        HashSet<string> Visited,
        List<Connection> Legs)
    {
        public int TotalMinutes => InVehicleMinutes + BufferMinutes;
    }

    public IReadOnlyList<Journey> FindParetoRoutes(
        TransportGraph graph,
        string fromPlaceId,
        string toPlaceId,
        IReadOnlySet<TransportMode>? allowedModes = null,
        IReadOnlyList<Place>? virtualPlaces = null,
        IReadOnlyList<Connection>? virtualConnections = null,
        int maxResults = 5)
    {
        ArgumentNullException.ThrowIfNull(graph);

        if (string.IsNullOrWhiteSpace(fromPlaceId) || string.IsNullOrWhiteSpace(toPlaceId))
            return Array.Empty<Journey>();

        if (string.Equals(fromPlaceId, toPlaceId, StringComparison.OrdinalIgnoreCase))
            return Array.Empty<Journey>();

        var virtualPlaceMap = new Dictionary<string, Place>(StringComparer.OrdinalIgnoreCase);
        if (virtualPlaces is not null)
        {
            foreach (var vp in virtualPlaces)
                virtualPlaceMap[vp.Id] = vp;
        }

        var originPlace = ResolvePlace(fromPlaceId, graph, virtualPlaceMap);
        var destPlace = ResolvePlace(toPlaceId, graph, virtualPlaceMap);
        if (originPlace is null || destPlace is null)
            return Array.Empty<Journey>();

        var directKm = FareModels.HaversineKm(
            originPlace.Latitude, originPlace.Longitude,
            destPlace.Latitude, destPlace.Longitude);
        var hasGeoCoords = directKm > 0.01 &&
            !(originPlace.Latitude == 0 && originPlace.Longitude == 0) &&
            !(destPlace.Latitude == 0 && destPlace.Longitude == 0);
        var maxAllowedTotalKm = Math.Max(directKm * 1.65, directKm + 75.0);

        var virtualAdj = new Dictionary<string, List<Connection>>(StringComparer.OrdinalIgnoreCase);
        if (virtualConnections is not null)
        {
            foreach (var vc in virtualConnections)
            {
                if (!virtualAdj.TryGetValue(vc.FromPlaceId, out var list))
                {
                    list = new List<Connection>();
                    virtualAdj[vc.FromPlaceId] = list;
                }
                list.Add(vc);
            }
        }

        var settledByState = new Dictionary<string, List<SearchLabel>>(StringComparer.OrdinalIgnoreCase);
        var destinationLabels = new List<SearchLabel>();
        var frontier = new PriorityQueue<SearchLabel, double>();

        var start = new SearchLabel(
            fromPlaceId,
            null,
            0m,
            0,
            0,
            0,
            0.0,
            new HashSet<string>(StringComparer.OrdinalIgnoreCase) { fromPlaceId },
            new List<Connection>());

        frontier.Enqueue(start, 0.0);

        var iterations = 0;
        while (frontier.TryDequeue(out var current, out _) && iterations < MaxIterations)
        {
            iterations++;

            var stateKey = $"{current.NodeId}|{current.FareSystem ?? string.Empty}";
            if (!settledByState.TryGetValue(stateKey, out var existing))
            {
                existing = new List<SearchLabel>();
                settledByState[stateKey] = existing;
            }

            if (IsDominated(current, existing))
                continue;

            existing.RemoveAll(e => Dominates(current, e));
            existing.Add(current);

            if (string.Equals(current.NodeId, toPlaceId, StringComparison.OrdinalIgnoreCase))
            {
                if (!IsDominated(current, destinationLabels))
                    destinationLabels.Add(current);
                continue;
            }

            if (current.Legs.Count >= MaxRawHops)
                continue;

            var currPlace = ResolvePlace(current.NodeId, graph, virtualPlaceMap);

            foreach (var leg in GetOutgoingConnections(graph, virtualAdj, current.NodeId))
            {
                if (allowedModes is not null && !allowedModes.Contains(leg.Mode))
                    continue;

                if (leg.FareQuality == DataQuality.Unavailable || leg.FareRupiah is null || leg.FareRupiah < 0m)
                    continue;

                if (leg.Mode == TransportMode.Walk && leg.Duration.TotalMinutes > FareModels.MaxWalkMinutes)
                    continue;

                if (current.Visited.Contains(leg.ToPlaceId))
                    continue;

                var prevLeg = current.Legs.Count > 0 ? current.Legs[^1] : null;
                if (prevLeg is not null && IsAccessMode(prevLeg.Mode) && IsAccessMode(leg.Mode))
                    continue;

                var nextTraveledKm = current.TraveledKm;
                if (hasGeoCoords && currPlace is not null)
                {
                    var nextPlace = ResolvePlace(leg.ToPlaceId, graph, virtualPlaceMap);
                    if (nextPlace is not null && !(nextPlace.Latitude == 0 && nextPlace.Longitude == 0))
                    {
                        var legKm = FareModels.HaversineKm(
                            currPlace.Latitude, currPlace.Longitude,
                            nextPlace.Latitude, nextPlace.Longitude);
                        var remCurr = FareModels.HaversineKm(
                            currPlace.Latitude, currPlace.Longitude,
                            destPlace.Latitude, destPlace.Longitude);
                        var remNext = FareModels.HaversineKm(
                            nextPlace.Latitude, nextPlace.Longitude,
                            destPlace.Latitude, destPlace.Longitude);

                        nextTraveledKm = current.TraveledKm + legKm;

                        // 1. Detour ceiling: prevent absurdly long detours on intercity journeys
                        if (directKm >= 35.0 && (nextTraveledKm + remNext) > maxAllowedTotalKm)
                            continue;

                        // 2. Anti-backtracking: never take a long intercity leg (>= 45 km)
                        //    that moves significantly FURTHER away from the destination
                        if (directKm >= 60.0 && legKm >= 45.0)
                        {
                            var maxBackwardKm = nextPlace.HubType == HubType.Airport ? 75.0 : 28.0;
                            if (remNext > remCurr + maxBackwardKm)
                                continue;
                        }
                    }
                }

                var sameFareSystem =
                    !string.IsNullOrEmpty(leg.FareSystem) &&
                    string.Equals(current.FareSystem, leg.FareSystem, StringComparison.OrdinalIgnoreCase) &&
                    prevLeg?.Mode == leg.Mode;

                var appliedFare = sameFareSystem
                    ? (leg.ContinuationFareRupiah ?? 0m)
                    : leg.FareRupiah.Value;

                var addedBuffer = sameFareSystem
                    ? 0
                    : BoardingBufferPolicy.GetBufferMinutes(leg.Mode);

                var addedTransfer = current.Legs.Count == 0 || sameFareSystem ? 0 : 1;

                var nextVisited = new HashSet<string>(current.Visited, StringComparer.OrdinalIgnoreCase)
                {
                    leg.ToPlaceId
                };

                var materializedLeg = leg with
                {
                    FareRupiah = appliedFare,
                    BoardingBufferMinutes = addedBuffer
                };

                var nextLegs = new List<Connection>(current.Legs.Count + 1);
                nextLegs.AddRange(current.Legs);
                nextLegs.Add(materializedLeg);

                var next = new SearchLabel(
                    leg.ToPlaceId,
                    leg.FareSystem,
                    current.Cost + appliedFare,
                    current.InVehicleMinutes + (int)Math.Round(leg.Duration.TotalMinutes),
                    current.BufferMinutes + addedBuffer,
                    current.Transfers + addedTransfer,
                    nextTraveledKm,
                    nextVisited,
                    nextLegs);

                var nextKey = $"{next.NodeId}|{next.FareSystem ?? string.Empty}";
                if (settledByState.TryGetValue(nextKey, out var targetSettled) && IsDominated(next, targetSettled))
                    continue;

                if (IsDominated(next, destinationLabels))
                    continue;

                var priority = ((double)next.Cost / 10_000.0) + (next.TotalMinutes / 10.0);
                frontier.Enqueue(next, priority);
            }
        }

        // Final Pareto prune + leg consolidation + deduplication
        var paretoLabels = destinationLabels
            .Where((lbl, idx) => !destinationLabels.Where((_, oIdx) => oIdx != idx).Any(o => Dominates(o, lbl)))
            .ToList();

        var uniqueBySig = new Dictionary<string, Journey>(StringComparer.OrdinalIgnoreCase);
        foreach (var lbl in paretoLabels)
        {
            var consolidated = ConsolidateContinuousLegs(lbl.Legs, graph, virtualPlaceMap);
            var journey = new Journey(consolidated);
            var sig = string.Join('|', consolidated.Select(l =>
                $"{l.FromPlaceId}-{l.Mode}-{l.ToPlaceId}-{l.FareRupiah}-{(int)Math.Round(l.Duration.TotalMinutes)}"));
            if (!uniqueBySig.ContainsKey(sig))
                uniqueBySig[sig] = journey;
        }

        var ordered = uniqueBySig.Values
            .OrderBy(j => j.TotalFareRupiah)
            .ThenBy(j => j.TotalDuration)
            .ToList();

        return TagAndSelectParetoStrategies(ordered, maxResults);
    }

    private static List<Connection> ConsolidateContinuousLegs(
        List<Connection> rawLegs,
        TransportGraph graph,
        Dictionary<string, Place> virtualPlaces)
    {
        var merged = new List<Connection>();

        foreach (var leg in rawLegs)
        {
            if (merged.Count > 0)
            {
                var prev = merged[^1];
                if (!string.IsNullOrEmpty(prev.FareSystem) &&
                    string.Equals(prev.FareSystem, leg.FareSystem, StringComparison.OrdinalIgnoreCase) &&
                    prev.Mode == leg.Mode)
                {
                    var viaId = prev.ToPlaceId;
                    var viaIds = new List<string>(prev.ViaPlaceIds ?? Array.Empty<string>()) { viaId };
                    var viaNames = viaIds
                        .Select(id => ResolvePlaceName(id, graph, virtualPlaces))
                        .Take(2);

                    merged[^1] = prev with
                    {
                        ToPlaceId = leg.ToPlaceId,
                        FareRupiah = (prev.FareRupiah ?? 0m) + (leg.FareRupiah ?? 0m),
                        Duration = prev.Duration + leg.Duration,
                        FareQuality = WorstQuality(prev.FareQuality, leg.FareQuality),
                        ViaPlaceIds = viaIds,
                        Note = $"{prev.Mode} terintegrasi (via {string.Join(", ", viaNames)})"
                    };
                    continue;
                }
            }

            merged.Add(leg);
        }

        return merged;
    }

    private static IReadOnlyList<Journey> TagAndSelectParetoStrategies(List<Journey> journeys, int maxResults)
    {
        if (journeys.Count == 0)
            return Array.Empty<Journey>();

        var cheapest = journeys.OrderBy(j => j.TotalFareRupiah).ThenBy(j => j.TotalDuration).First();
        var fastest = journeys.OrderBy(j => j.TotalDuration).ThenBy(j => j.TotalFareRupiah).First();

        // Only consider routes strictly sitting between cheapest and fastest as "Seimbang"
        Journey? balanced = null;
        if (journeys.Count >= 3)
        {
            var minCost = (double)cheapest.TotalFareRupiah;
            var maxCost = (double)journeys.Max(j => j.TotalFareRupiah);
            var minTime = fastest.TotalDuration.TotalMinutes;
            var maxTime = journeys.Max(j => j.TotalDuration.TotalMinutes);
            var bestDist = double.PositiveInfinity;

            foreach (var j in journeys)
            {
                if (ReferenceEquals(j, cheapest) || ReferenceEquals(j, fastest))
                    continue;

                if (j.TotalDuration >= cheapest.TotalDuration)
                    continue;

                var normCost = maxCost == minCost ? 0.0 : ((double)j.TotalFareRupiah - minCost) / (maxCost - minCost);
                var normTime = maxTime == minTime ? 0.0 : (j.TotalDuration.TotalMinutes - minTime) / (maxTime - minTime);
                var dist = Math.Sqrt((normCost * normCost) + (normTime * normTime));
                if (dist < bestDist)
                {
                    bestDist = dist;
                    balanced = j;
                }
            }
        }

        var tagged = journeys.Select(j =>
        {
            var (tag, label) =
                ReferenceEquals(j, cheapest) && ReferenceEquals(j, fastest) ? ("cheapest", "Optimal")
                : ReferenceEquals(j, cheapest) ? ("cheapest", "Termurah")
                : ReferenceEquals(j, fastest) ? ("fastest", "Tercepat")
                : ReferenceEquals(j, balanced) ? ("balanced", "Seimbang")
                : j.TransferCount < cheapest.TransferCount ? ("pareto", "Minim Transit")
                : ("pareto", "Alternatif");

            string? tradeoff = null;
            if (journeys.Count >= 2)
            {
                if (ReferenceEquals(j, cheapest) && fastest.TotalFareRupiah > j.TotalFareRupiah)
                {
                    var saved = fastest.TotalFareRupiah - j.TotalFareRupiah;
                    if (saved >= 5_000m)
                        tradeoff = $"Hemat {FormatShortRupiah(saved)}";
                }
                else if (ReferenceEquals(j, fastest) && cheapest.TotalDuration > j.TotalDuration)
                {
                    var fasterMins = (int)Math.Round((cheapest.TotalDuration - j.TotalDuration).TotalMinutes);
                    if (fasterMins >= 10)
                        tradeoff = $"{FormatDuration(fasterMins)} lebih cepat";
                }
                else if ((cheapest.TotalDuration - j.TotalDuration).TotalMinutes >= 15)
                {
                    var fasterMins = (int)Math.Round((cheapest.TotalDuration - j.TotalDuration).TotalMinutes);
                    tradeoff = $"{FormatDuration(fasterMins)} lebih cepat";
                }
            }

            return j.WithStrategy(tag, label, tradeoff);
        }).ToList();

        var priority = tagged.Where(j => j.StrategyTag is "cheapest" or "fastest" or "balanced").ToList();
        var others = tagged.Where(j => j.StrategyTag is not ("cheapest" or "fastest" or "balanced")).ToList();

        return priority.Concat(others).Take(Math.Max(1, maxResults)).ToList();
    }

    private static bool IsAccessMode(TransportMode mode) =>
        mode is TransportMode.Ojek or TransportMode.Walk;

    private static Place? ResolvePlace(string id, TransportGraph graph, Dictionary<string, Place> virtualPlaces)
    {
        if (virtualPlaces.TryGetValue(id, out var vp))
            return vp;
        return graph.TryGetPlace(id, out var gp) ? gp : null;
    }

    private static IEnumerable<Connection> GetOutgoingConnections(
        TransportGraph graph,
        Dictionary<string, List<Connection>> virtualAdj,
        string nodeId)
    {
        foreach (var c in graph.ConnectionsFrom(nodeId))
            yield return c;

        if (virtualAdj.TryGetValue(nodeId, out var vList))
        {
            foreach (var vc in vList)
                yield return vc;
        }
    }

    private static bool Dominates(SearchLabel a, SearchLabel b) =>
        a.Cost <= b.Cost &&
        a.TotalMinutes <= b.TotalMinutes &&
        a.Transfers <= b.Transfers &&
        (a.Cost < b.Cost || a.TotalMinutes < b.TotalMinutes || a.Transfers < b.Transfers);

    private static bool IsDominated(SearchLabel candidate, List<SearchLabel> list) =>
        list.Any(e => Dominates(e, candidate));

    private static DataQuality WorstQuality(DataQuality a, DataQuality b) =>
        a == DataQuality.Unavailable || b == DataQuality.Unavailable ? DataQuality.Unavailable
        : a == DataQuality.Estimated || b == DataQuality.Estimated ? DataQuality.Estimated
        : DataQuality.Verified;

    private static string ResolvePlaceName(string id, TransportGraph graph, Dictionary<string, Place> virtualPlaces)
    {
        if (virtualPlaces.TryGetValue(id, out var vp))
            return vp.Name.Split('(')[0].Trim();
        if (graph.TryGetPlace(id, out var gp) && gp is not null)
            return gp.Name.Split('(')[0].Trim();
        return id;
    }

    private static string FormatShortRupiah(decimal amount) =>
        amount >= 1_000_000m
            ? $"Rp {amount / 1_000_000m:0.##} jt"
            : $"Rp {Math.Round(amount / 1_000m)}rb";

    private static string FormatDuration(int totalMinutes)
    {
        if (totalMinutes < 60) return $"{totalMinutes}m";
        var h = totalMinutes / 60;
        var m = totalMinutes % 60;
        return m == 0 ? $"{h}j" : $"{h}j {m}m";
    }
}
