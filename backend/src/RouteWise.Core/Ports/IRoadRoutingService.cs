namespace RouteWise.Core.Ports;

public sealed record RoadRouteMetrics(
    double DistanceKm,
    int DurationMinutes,
    IReadOnlyList<double[]>? Geometry,
    bool ViaLiveRouter,
    bool CrossesWater = false);

/// <summary>
/// Outbound port for resolving real road distance, urban-calibrated duration,
/// and street geometry between two coordinates (e.g. via OSRM with Haversine fallback).
/// </summary>
public interface IRoadRoutingService
{
    Task<RoadRouteMetrics> GetRoadRouteAsync(
        double fromLat,
        double fromLon,
        double toLat,
        double toLon,
        CancellationToken cancellationToken = default);
}
