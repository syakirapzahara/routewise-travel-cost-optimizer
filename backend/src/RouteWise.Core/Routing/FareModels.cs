namespace RouteWise.Core.Routing;

/// <summary>
/// Pure geospatial and realistic consumer tariff models (Haversine distance,
/// GoRide/GrabBike realistic fare estimator including platform fee, and
/// Indonesian urban traffic speed calibration).
/// </summary>
public static class FareModels
{
    private const double EarthRadiusKm = 6371.0;

    public static double HaversineKm(double lat1, double lon1, double lat2, double lon2)
    {
        static double ToRad(double deg) => deg * Math.PI / 180.0;
        var dLat = ToRad(lat2 - lat1);
        var dLon = ToRad(lon2 - lon1);
        var a = Math.Pow(Math.Sin(dLat / 2.0), 2)
              + Math.Cos(ToRad(lat1)) * Math.Cos(ToRad(lat2)) * Math.Pow(Math.Sin(dLon / 2.0), 2);
        return 2.0 * EarthRadiusKm * Math.Asin(Math.Sqrt(a));
    }

    /// <summary>
    /// Realistic consumer GoRide / GrabBike fare estimate (IDR) including platform fee:
    /// - Base (<= 3 km): Rp 14.000 (Rp 10.000 base + Rp 4.000 app/platform fee)
    /// - 3 to 12 km: + Rp 3.200 / km
    /// - > 12 km: + Rp 3.500 / km (long-distance tier)
    /// Rounded to nearest Rp 1.000.
    /// </summary>
    public static decimal EstimateOjekFareRupiah(double distanceKm)
    {
        double raw;
        if (distanceKm <= 3.0)
        {
            raw = 14_000.0;
        }
        else if (distanceKm <= 12.0)
        {
            raw = 14_000.0 + ((distanceKm - 3.0) * 3_200.0);
        }
        else
        {
            raw = 14_000.0 + (9.0 * 3_200.0) + ((distanceKm - 12.0) * 3_500.0);
        }

        return Math.Max(14_000m, Math.Round((decimal)(raw / 1_000.0), MidpointRounding.AwayFromZero) * 1_000m);
    }

    /// <summary>
    /// Calibrates realistic Indonesian urban motorcycle travel time (~25 km/h avg + 3 min pickup)
    /// over OSRM free-flow durations.
    /// </summary>
    public static int CalibrateUrbanOjekMinutes(double distanceKm, double? osrmFreeFlowMinutes)
    {
        var urbanSpeedMins = (distanceKm / 25.0) * 60.0;
        var scaledOsrmMins = osrmFreeFlowMinutes.HasValue ? osrmFreeFlowMinutes.Value * 1.9 : urbanSpeedMins;
        return Math.Max(6, (int)Math.Round(Math.Max(urbanSpeedMins, scaledOsrmMins) + 3.0));
    }

    public const int MaxWalkMinutes = 30;

    public static int EstimateWalkMinutes(double distanceKm) =>
        Math.Max(3, (int)Math.Round(distanceKm * 13.0));

    /// <summary>
    /// Walking is only recommended when total walking time is <= 30 minutes;
    /// longer distances should use Ojek Online instead.
    /// </summary>
    public static bool IsWalkable(double distanceKm) =>
        EstimateWalkMinutes(distanceKm) <= MaxWalkMinutes;

    /// <summary>
    /// Classifies coordinates into major Indonesian land/island zones so road-only modes
    /// (Walk, Ojek) are NEVER allowed to jump across open sea straits (e.g. Java <-> Karimunjawa,
    /// Java <-> Bali, Bali <-> Nusa Penida, Bali <-> Lombok, Java <-> Sumatra).
    /// </summary>
    public static string GetIslandZone(double lat, double lon)
    {
        // Karimunjawa archipelago (Java Sea)
        if (lat is >= -6.08 and <= -5.65 && lon is >= 110.20 and <= 110.70)
            return "Karimunjawa";

        // Nusa Penida / Lembongan / Ceningan
        if (lat is >= -8.86 and <= -8.64 && lon is >= 115.40 and <= 115.66)
            return "NusaPenida";

        // Lombok
        if (lat is >= -9.05 and <= -8.15 && lon is >= 115.78 and <= 116.82)
            return "Lombok";

        // Bali mainland
        if (lat is >= -8.88 and <= -8.04 && lon is >= 114.42 and <= 115.72)
            return "Bali";

        // Sumatra (west of Sunda Strait)
        if (lon < 105.87 && lat > -6.00)
            return "Sumatra";
        if (lon < 105.10)
            return "Sumatra";

        // Java mainland (including Madura bridge corridor)
        if (lat is >= -8.85 and <= -5.85 && lon is >= 105.05 and <= 114.42)
            return "Java";

        return "Other";
    }

    public static bool CanConnectByLand(double lat1, double lon1, double lat2, double lon2)
    {
        var z1 = GetIslandZone(lat1, lon1);
        var z2 = GetIslandZone(lat2, lon2);
        if (z1 == "Other" || z2 == "Other")
            return HaversineKm(lat1, lon1, lat2, lon2) <= 25.0;
        return string.Equals(z1, z2, StringComparison.Ordinal);
    }

    /// <summary>
    /// Computes an honest worst-case / peak-season upper bound (IDR) so users are never
    /// misled by optimistic base fares during rain surges, peak hours, or high-demand train/flight tiers.
    /// </summary>
    public static decimal EstimateWorstCaseFareRupiah(
        Domain.TransportMode mode,
        decimal baseFareRupiah,
        Domain.DataQuality quality,
        string? note = null)
    {
        if (baseFareRupiah <= 0m) return 0m;

        var n = (note ?? string.Empty).ToLowerInvariant();
        if (mode is Domain.TransportMode.Walk
            or Domain.TransportMode.TransJakarta
            or Domain.TransportMode.MRT
            or Domain.TransportMode.KRL
            or Domain.TransportMode.LRT
            or Domain.TransportMode.Ferry)
        {
            return baseFareRupiah;
        }

        if (mode == Domain.TransportMode.Train)
        {
            if (n.Contains("pso") || n.Contains("ka bandara") || n.Contains("commuter"))
                return baseFareRupiah;

            return RoundUp(baseFareRupiah * 1.40m, 5_000m);
        }

        if (mode == Domain.TransportMode.Whoosh)
            return RoundUp(baseFareRupiah * 1.35m, 5_000m);

        if (mode == Domain.TransportMode.Bus)
        {
            if (quality == Domain.DataQuality.Verified && baseFareRupiah <= 25_000m)
                return baseFareRupiah;

            return RoundUp(baseFareRupiah * 1.30m, 5_000m);
        }

        if (mode == Domain.TransportMode.Shuttle)
            return RoundUp(baseFareRupiah * 1.25m, 5_000m);

        if (mode == Domain.TransportMode.Ojek)
            return RoundUp(baseFareRupiah * 1.55m, 1_000m);

        if (mode == Domain.TransportMode.Flight)
            return RoundUp(baseFareRupiah * 1.65m, 10_000m);

        return baseFareRupiah;
    }

    private static decimal RoundUp(decimal value, decimal step) =>
        Math.Ceiling(value / step) * step;
}
