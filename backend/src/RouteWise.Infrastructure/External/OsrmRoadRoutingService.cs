using System.Globalization;
using System.Text.Json;
using RouteWise.Core.Ports;
using RouteWise.Core.Routing;

namespace RouteWise.Infrastructure.External;

/// <summary>
/// Queries public OSRM (OpenStreetMap) for real driving distance and street polyline
/// geometry, calibrating travel time for Indonesian urban conditions.
/// Falls back gracefully to Haversine × 1.35 if OSRM is slow or unreachable.
/// </summary>
public sealed class OsrmRoadRoutingService : IRoadRoutingService
{
    private readonly HttpClient _http;

    public OsrmRoadRoutingService(HttpClient http)
    {
        _http = http;
    }

    public async Task<RoadRouteMetrics> GetRoadRouteAsync(
        double fromLat,
        double fromLon,
        double toLat,
        double toLon,
        CancellationToken cancellationToken = default)
    {
        var straightKm = FareModels.HaversineKm(fromLat, fromLon, toLat, toLon);

        try
        {
            var url = string.Format(
                CultureInfo.InvariantCulture,
                "route/v1/driving/{0:F5},{1:F5};{2:F5},{3:F5}?overview=simplified&geometries=geojson&steps=true",
                fromLon, fromLat, toLon, toLat);

            using var response = await _http.GetAsync(url, cancellationToken);
            if (response.IsSuccessStatusCode)
            {
                await using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
                using var doc = await JsonDocument.ParseAsync(stream, cancellationToken: cancellationToken);
                if (doc.RootElement.TryGetProperty("routes", out var routes) && routes.GetArrayLength() > 0)
                {
                    var route = routes[0];
                    var crossesWater = false;
                    if (route.TryGetProperty("legs", out var legsElem))
                    {
                        foreach (var legElem in legsElem.EnumerateArray())
                        {
                            if (!legElem.TryGetProperty("steps", out var stepsElem)) continue;
                            foreach (var step in stepsElem.EnumerateArray())
                            {
                                if (step.TryGetProperty("mode", out var modeProp) &&
                                    string.Equals(modeProp.GetString(), "ferry", StringComparison.OrdinalIgnoreCase))
                                {
                                    crossesWater = true;
                                    break;
                                }
                            }
                            if (crossesWater) break;
                        }
                    }

                    var distanceKm = Math.Max(0.15, route.GetProperty("distance").GetDouble() / 1000.0);
                    var osrmMinutes = route.GetProperty("duration").GetDouble() / 60.0;
                    var calibratedMinutes = FareModels.CalibrateUrbanOjekMinutes(distanceKm, osrmMinutes);

                    List<double[]>? geometry = null;
                    if (route.TryGetProperty("geometry", out var geom) &&
                        geom.TryGetProperty("coordinates", out var coords))
                    {
                        geometry = new List<double[]>(coords.GetArrayLength());
                        foreach (var pt in coords.EnumerateArray())
                        {
                            var lng = pt[0].GetDouble();
                            var lat = pt[1].GetDouble();
                            geometry.Add([lat, lng]);
                        }
                    }

                    return new RoadRouteMetrics(distanceKm, calibratedMinutes, geometry, ViaLiveRouter: true, CrossesWater: crossesWater);
                }
            }
        }
        catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
        {
            throw;
        }
        catch (Exception ex) when (ex is HttpRequestException or TaskCanceledException or JsonException)
        {
            // Graceful degradation to Haversine below when public OSRM times out or is unreachable.
        }

        var fallbackKm = Math.Max(0.15, straightKm * 1.35);
        var fallbackMinutes = FareModels.CalibrateUrbanOjekMinutes(fallbackKm, null);
        return new RoadRouteMetrics(fallbackKm, fallbackMinutes, null, ViaLiveRouter: false);
    }
}
