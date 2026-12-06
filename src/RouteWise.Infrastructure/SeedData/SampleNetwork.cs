using RouteWise.Core.Domain;
using RouteWise.Core.Routing;

namespace RouteWise.Infrastructure.SeedData;

/// <summary>
/// A small, hand-built slice of the Jakarta → Bali corridor. This is temporary
/// seed data so the API works end-to-end before real GTFS / OSM feeds are
/// loaded. Fares are illustrative; each carries an honest DataQuality tag.
/// </summary>
public static class SampleNetwork
{
    public static TransportGraph Build()
    {
        var graph = new TransportGraph();

        // --- Places (nodes) ---
        var jakarta   = new Place("JKT", "Jakarta (Gambir)",       "Jakarta",   -6.1766, 106.8306);
        var surabaya  = new Place("SBY", "Surabaya (Gubeng)",      "Surabaya",  -7.2654, 112.7520);
        var banyuwangi= new Place("BWI", "Banyuwangi (Ketapang)",  "Banyuwangi",-8.1436, 114.3925);
        var gilimanuk = new Place("GLM", "Gilimanuk Port",         "Jembrana",  -8.1620, 114.4360);
        var denpasar  = new Place("DPS", "Denpasar (Mengwi)",      "Denpasar",  -8.6500, 115.1670);

        foreach (var p in new[] { jakarta, surabaya, banyuwangi, gilimanuk, denpasar })
            graph.AddPlace(p);

        // --- Connections (edges) ---
        // Jakarta → Surabaya: night train (official fare → verified).
        graph.AddConnection(new Connection("JKT", "SBY", TransportMode.Train,
            FareRupiah: 150_000m, Duration: TimeSpan.FromHours(11), DataQuality.Verified));

        // Surabaya → Banyuwangi: local train (verified).
        graph.AddConnection(new Connection("SBY", "BWI", TransportMode.Train,
            FareRupiah: 88_000m, Duration: TimeSpan.FromHours(6), DataQuality.Verified));

        // Banyuwangi → Gilimanuk: ferry across the strait (estimated).
        graph.AddConnection(new Connection("BWI", "GLM", TransportMode.Ferry,
            FareRupiah: 10_000m, Duration: TimeSpan.FromMinutes(45), DataQuality.Estimated));

        // Gilimanuk → Denpasar: local bus (estimated).
        graph.AddConnection(new Connection("GLM", "DPS", TransportMode.Bus,
            FareRupiah: 60_000m, Duration: TimeSpan.FromHours(4), DataQuality.Estimated));

        // Alternative: Jakarta → Surabaya by flight (faster, pricier, estimated).
        graph.AddConnection(new Connection("JKT", "SBY", TransportMode.Flight,
            FareRupiah: 900_000m, Duration: TimeSpan.FromMinutes(90), DataQuality.Estimated));

        return graph;
    }
}
