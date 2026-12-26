using RouteWise.Application.Caching;
using RouteWise.Application.Models;
using RouteWise.Core.Domain;
using RouteWise.Core.Ports;
using RouteWise.Core.Routing;

namespace RouteWise.Application.Services;

public interface IJourneyService
{
    Task<Journey?> FindCheapestAsync(string fromPlaceId, string toPlaceId, CancellationToken ct = default);
    Task<JourneyPlanResult?> PlanDoorToDoorAsync(JourneyPlanRequest request, CancellationToken ct = default);
}

/// <summary>
/// Orchestrates cached graph lookup, category-aware nearest-hub OSRM snapping
/// for exact user coordinates, and multi-criteria Pareto optimization.
/// </summary>
public sealed class JourneyService : IJourneyService
{
    private static readonly IReadOnlyDictionary<HubType, double> CategoryMaxRadiusKm =
        new Dictionary<HubType, double>
        {
            [HubType.TransJakartaStop] = 5.5,
            [HubType.KrlStation] = 12.0,
            [HubType.MrtStation] = 10.0,
            [HubType.LrtStation] = 10.0,
            [HubType.ShuttlePool] = 22.0,
            [HubType.BusTerminal] = 30.0,
            [HubType.HighSpeedRail] = 28.0,
            [HubType.TrainStation] = 35.0,
            [HubType.FerryPort] = 30.0,
            [HubType.Airport] = 55.0,
        };

    private static readonly IReadOnlyDictionary<HubType, int> CategoryMaxHubs =
        new Dictionary<HubType, int>
        {
            [HubType.TrainStation] = 2,
            [HubType.BusTerminal] = 2,
            [HubType.ShuttlePool] = 2,
            [HubType.KrlStation] = 2,
        };

    private readonly ITransportGraphRepository _repository;
    private readonly CachedGraphProvider _graphCache;
    private readonly IJourneyPlanner _cheapestPlanner;
    private readonly IParetoJourneyPlanner _paretoPlanner;
    private readonly IRoadRoutingService _roadRouter;

    public JourneyService(
        ITransportGraphRepository repository,
        CachedGraphProvider graphCache,
        IJourneyPlanner cheapestPlanner,
        IParetoJourneyPlanner paretoPlanner,
        IRoadRoutingService roadRouter)
    {
        _repository = repository;
        _graphCache = graphCache;
        _cheapestPlanner = cheapestPlanner;
        _paretoPlanner = paretoPlanner;
        _roadRouter = roadRouter;
    }

    public async Task<Journey?> FindCheapestAsync(
        string fromPlaceId,
        string toPlaceId,
        CancellationToken ct = default)
    {
        var graph = await _graphCache.GetOrLoadAsync(_repository, ct);
        return _cheapestPlanner.FindBest(graph, fromPlaceId, toPlaceId);
    }

    public async Task<JourneyPlanResult?> PlanDoorToDoorAsync(
        JourneyPlanRequest request,
        CancellationToken ct = default)
    {
        ArgumentNullException.ThrowIfNull(request);

        var graph = await _graphCache.GetOrLoadAsync(_repository, ct);
        var virtualPlaces = new List<Place>();
        var virtualConnections = new List<Connection>();
        var usedLiveRoad = false;

        var origin = ResolveEndpoint(graph, request.Origin, "CUSTOM_FROM", virtualPlaces);
        var dest = ResolveEndpoint(graph, request.Destination, "CUSTOM_TO", virtualPlaces);

        if (origin is null || dest is null)
            return null;

        if (FareModels.HaversineKm(origin.Latitude, origin.Longitude, dest.Latitude, dest.Longitude) < 0.08)
            return new JourneyPlanResult(origin, dest, Array.Empty<Journey>(), false);

        if (request.Origin.IsCustomCoordinate)
        {
            var (legs, live) = await BuildAccessLegsAsync(origin, graph.Places, isOrigin: true, ct);
            virtualConnections.AddRange(legs);
            usedLiveRoad |= live;
        }

        if (request.Destination.IsCustomCoordinate)
        {
            var (legs, live) = await BuildAccessLegsAsync(dest, graph.Places, isOrigin: false, ct);
            virtualConnections.AddRange(legs);
            usedLiveRoad |= live;
        }

        // Short regional same-island trips (<= 48 km) also evaluate direct Walk / Ojek
        var straightKm = FareModels.HaversineKm(origin.Latitude, origin.Longitude, dest.Latitude, dest.Longitude);
        if (straightKm <= 48.0 && FareModels.CanConnectByLand(origin.Latitude, origin.Longitude, dest.Latitude, dest.Longitude))
        {
            var direct = await _roadRouter.GetRoadRouteAsync(
                origin.Latitude, origin.Longitude, dest.Latitude, dest.Longitude, ct);
            usedLiveRoad |= direct.ViaLiveRouter;

            if (!direct.CrossesWater)
            {
                if (FareModels.IsWalkable(direct.DistanceKm))
                {
                    virtualConnections.Add(new Connection(
                        origin.Id,
                        dest.Id,
                        TransportMode.Walk,
                        0m,
                        TimeSpan.FromMinutes(FareModels.EstimateWalkMinutes(direct.DistanceKm)),
                        DataQuality.Verified,
                        Note: $"Jalan kaki langsung {direct.DistanceKm:0.0} km",
                        Geometry: direct.Geometry));
                }

                if (direct.DistanceKm <= 65.0)
                {
                    virtualConnections.Add(new Connection(
                        origin.Id,
                        dest.Id,
                        TransportMode.Ojek,
                        FareModels.EstimateOjekFareRupiah(direct.DistanceKm),
                        TimeSpan.FromMinutes(direct.DurationMinutes),
                        DataQuality.Estimated,
                        Note: direct.ViaLiveRouter
                            ? $"Est. GoRide / GrabBike langsung · {direct.DistanceKm:0.0} km"
                            : $"Est. GoRide / GrabBike langsung · ~{direct.DistanceKm:0.0} km",
                        Geometry: direct.Geometry));
                }
            }
        }

        var journeys = _paretoPlanner.FindParetoRoutes(
            graph,
            origin.Id,
            dest.Id,
            request.AllowedModes,
            virtualPlaces,
            virtualConnections,
            request.MaxResults);

        return new JourneyPlanResult(origin, dest, journeys, usedLiveRoad);
    }

    private static Place? ResolveEndpoint(
        TransportGraph graph,
        LocationEndpoint endpoint,
        string customId,
        List<Place> virtualPlaces)
    {
        if (!string.IsNullOrWhiteSpace(endpoint.PlaceId))
        {
            return graph.TryGetPlace(endpoint.PlaceId, out var existing) ? existing : null;
        }

        if (endpoint.Latitude.HasValue && endpoint.Longitude.HasValue)
        {
            var custom = new Place(
                customId,
                string.IsNullOrWhiteSpace(endpoint.Name) ? "Lokasi Pilihan" : endpoint.Name.Trim(),
                "Indonesia",
                endpoint.Latitude.Value,
                endpoint.Longitude.Value,
                HubType.ExactLocation,
                endpoint.Address);
            virtualPlaces.Add(custom);
            return custom;
        }

        return null;
    }

    private async Task<(List<Connection> Legs, bool UsedLive)> BuildAccessLegsAsync(
        Place customPoint,
        IReadOnlyCollection<Place> hubs,
        bool isOrigin,
        CancellationToken ct)
    {
        var ranked = hubs
            .Where(h => FareModels.CanConnectByLand(customPoint.Latitude, customPoint.Longitude, h.Latitude, h.Longitude))
            .Select(h => (Hub: h, DistKm: FareModels.HaversineKm(customPoint.Latitude, customPoint.Longitude, h.Latitude, h.Longitude)))
            .OrderBy(x => x.DistKm)
            .ToList();

        var selected = new List<Place>();
        var typeCounts = new Dictionary<HubType, int>();

        foreach (var item in ranked)
        {
            var maxRadius = CategoryMaxRadiusKm.GetValueOrDefault(item.Hub.HubType, 25.0);
            if (item.DistKm > maxRadius) continue;

            var maxForType = CategoryMaxHubs.GetValueOrDefault(item.Hub.HubType, 1);
            var currentCount = typeCounts.GetValueOrDefault(item.Hub.HubType, 0);
            if (currentCount >= maxForType) continue;

            typeCounts[item.Hub.HubType] = currentCount + 1;
            selected.Add(item.Hub);
            if (selected.Count >= 10) break;
        }

        // Only fall back to nearest same-island hub within realistic motorcycle reach (<= 45 km);
        // NEVER invent a 100+ km or cross-sea Ojek leg!
        if (selected.Count == 0 && ranked.Count > 0)
            selected.AddRange(ranked.Where(x => x.DistKm <= 45.0).Take(2).Select(x => x.Hub));

        var tasks = selected.Select(async hub =>
        {
            var fromPt = isOrigin ? customPoint : hub;
            var toPt = isOrigin ? hub : customPoint;
            var road = await _roadRouter.GetRoadRouteAsync(
                fromPt.Latitude, fromPt.Longitude, toPt.Latitude, toPt.Longitude, ct);

            var legs = new List<Connection>();
            if (road.CrossesWater || road.DistanceKm > 70.0)
                return (Legs: legs, Live: road.ViaLiveRouter);

            if (FareModels.IsWalkable(road.DistanceKm))
            {
                legs.Add(new Connection(
                    fromPt.Id,
                    toPt.Id,
                    TransportMode.Walk,
                    0m,
                    TimeSpan.FromMinutes(FareModels.EstimateWalkMinutes(road.DistanceKm)),
                    DataQuality.Verified,
                    Note: $"Jalan kaki {road.DistanceKm:0.0} km",
                    Geometry: road.Geometry));
            }

            legs.Add(new Connection(
                fromPt.Id,
                toPt.Id,
                TransportMode.Ojek,
                FareModels.EstimateOjekFareRupiah(road.DistanceKm),
                TimeSpan.FromMinutes(road.DurationMinutes),
                DataQuality.Estimated,
                Note: road.ViaLiveRouter
                    ? $"Est. GoRide / GrabBike · {road.DistanceKm:0.0} km"
                    : $"Est. GoRide / GrabBike · ~{road.DistanceKm:0.0} km",
                Geometry: road.Geometry));

            return (Legs: legs, Live: road.ViaLiveRouter);
        });

        var results = await Task.WhenAll(tasks);
        return (results.SelectMany(r => r.Legs).ToList(), results.Any(r => r.Live));
    }
}
