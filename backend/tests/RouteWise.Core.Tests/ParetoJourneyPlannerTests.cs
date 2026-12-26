using RouteWise.Core.Domain;
using RouteWise.Core.Routing;
using Xunit;

namespace RouteWise.Core.Tests;

public class ParetoJourneyPlannerTests
{
    [Fact]
    public void Surfaces_both_cheapest_and_fastest_non_dominated_routes()
    {
        var graph = new TransportGraph();
        graph.AddPlace(new Place("JKT", "Gambir", "Jakarta", -6.1766, 106.8306, HubType.TrainStation));
        graph.AddPlace(new Place("SBY", "Gubeng", "Surabaya", -7.2654, 112.7520, HubType.TrainStation));
        graph.AddPlace(new Place("DPS", "Mengwi", "Denpasar", -8.5453, 115.1778, HubType.BusTerminal));

        // Cheap slow overland
        graph.AddConnection(new Connection("JKT", "SBY", TransportMode.Train, 150_000m, TimeSpan.FromHours(10), DataQuality.Verified));
        graph.AddConnection(new Connection("SBY", "DPS", TransportMode.Bus, 200_000m, TimeSpan.FromHours(10), DataQuality.Estimated));
        // Expensive fast flight
        graph.AddConnection(new Connection("JKT", "DPS", TransportMode.Flight, 1_180_000m, TimeSpan.FromMinutes(115), DataQuality.Estimated));
        // Dominated option (more expensive AND slower than flight)
        graph.AddConnection(new Connection("JKT", "DPS", TransportMode.Bus, 1_500_000m, TimeSpan.FromHours(24), DataQuality.Estimated));

        var routes = new ParetoJourneyPlanner().FindParetoRoutes(graph, "JKT", "DPS");

        Assert.Equal(2, routes.Count);
        Assert.Contains(routes, r => r.StrategyTag == "cheapest" && r.TotalFareRupiah == 350_000m);
        Assert.Contains(routes, r => r.StrategyTag == "fastest" && r.TotalFareRupiah == 1_180_000m);
    }

    [Fact]
    public void Consolidates_integrated_transjakarta_corridors_into_single_flat_fare()
    {
        var graph = new TransportGraph();
        graph.AddPlace(new Place("SLP", "Slipi", "Jakarta", -6.1972, 106.7975, HubType.TransJakartaStop));
        graph.AddPlace(new Place("SMG", "Semanggi", "Jakarta", -6.2216, 106.8136, HubType.TransJakartaStop));
        graph.AddPlace(new Place("CWG", "Cawang", "Jakarta", -6.2504, 106.8732, HubType.TransJakartaStop));

        graph.AddConnection(new Connection("SLP", "SMG", TransportMode.TransJakarta, 3_500m, TimeSpan.FromMinutes(18), DataQuality.Verified, FareSystem: "TJ", ContinuationFareRupiah: 0m));
        graph.AddConnection(new Connection("SMG", "CWG", TransportMode.TransJakarta, 3_500m, TimeSpan.FromMinutes(24), DataQuality.Verified, FareSystem: "TJ", ContinuationFareRupiah: 0m));

        var routes = new ParetoJourneyPlanner().FindParetoRoutes(graph, "SLP", "CWG");

        Assert.Single(routes);
        var route = routes[0];
        Assert.Equal(3_500m, route.TotalFareRupiah);
        Assert.Single(route.Legs);
        Assert.Equal(0, route.TransferCount);
        Assert.Equal(42, (int)route.InVehicleDuration.TotalMinutes);
        Assert.Equal(6, (int)route.TransferBufferDuration.TotalMinutes);
    }

    [Fact]
    public void Prevents_unrealistic_ojek_to_walk_access_chaining()
    {
        var graph = new TransportGraph();
        graph.AddPlace(new Place("H1", "Hub 1", "Jakarta", 0, 0, HubType.BusTerminal));
        graph.AddPlace(new Place("H2", "Hub 2", "Jakarta", 0, 0, HubType.TrainStation));
        graph.AddConnection(new Connection("H1", "H2", TransportMode.Walk, 0m, TimeSpan.FromMinutes(5), DataQuality.Verified));

        var origin = new Place("CUSTOM_FROM", "Origin", "Jakarta", 0, 0, HubType.ExactLocation);
        var access = new Connection("CUSTOM_FROM", "H1", TransportMode.Ojek, 10_000m, TimeSpan.FromMinutes(10), DataQuality.Estimated);

        var routes = new ParetoJourneyPlanner().FindParetoRoutes(
            graph,
            "CUSTOM_FROM",
            "H2",
            virtualPlaces: [origin],
            virtualConnections: [access]);

        Assert.Empty(routes);
    }

    [Fact]
    public void Prevents_absurd_backtracking_through_jakarta_when_routing_jatinangor_to_yogyakarta()
    {
        var graph = new TransportGraph();
        graph.AddPlace(new Place("TRM_CLY", "Cileunyi", "Bandung", -6.9397, 107.7525, HubType.BusTerminal));
        graph.AddPlace(new Place("TRM_KPR", "Kp Rambutan", "Jakarta", -6.3095, 106.8824, HubType.BusTerminal));
        graph.AddPlace(new Place("KAI_KAC", "Stasiun Kiaracondong", "Bandung", -6.9250, 107.6468, HubType.TrainStation));
        graph.AddPlace(new Place("KAI_LPN", "Stasiun Lempuyangan", "Yogyakarta", -7.7904, 110.3755, HubType.TrainStation));

        // Artificially cheap reverse detour via Jakarta (130 km west then 430 km east!)
        graph.AddConnection(new Connection("TRM_CLY", "TRM_KPR", TransportMode.Bus, 30_000m, TimeSpan.FromHours(3), DataQuality.Verified));
        graph.AddConnection(new Connection("TRM_KPR", "KAI_LPN", TransportMode.Train, 50_000m, TimeSpan.FromHours(8), DataQuality.Verified));

        // Realistic direct eastbound route via Kiaracondong -> Lempuyangan
        graph.AddConnection(new Connection("TRM_CLY", "KAI_KAC", TransportMode.Bus, 10_000m, TimeSpan.FromMinutes(30), DataQuality.Estimated));
        graph.AddConnection(new Connection("KAI_KAC", "KAI_LPN", TransportMode.Train, 84_000m, TimeSpan.FromHours(7), DataQuality.Verified));

        var routes = new ParetoJourneyPlanner().FindParetoRoutes(graph, "TRM_CLY", "KAI_LPN");

        Assert.Single(routes);
        Assert.DoesNotContain(routes[0].Legs, l => l.ToPlaceId == "TRM_KPR" || l.FromPlaceId == "TRM_KPR");
        Assert.Contains(routes[0].Legs, l => l.ToPlaceId == "KAI_KAC");
    }

    [Fact]
    public void Blocks_land_only_ojek_or_walk_across_indonesian_sea_straits()
    {
        // Semarang (Java) -> Karimunjawa (Java Sea) MUST NOT connect by land
        Assert.False(FareModels.CanConnectByLand(-6.9643, 110.4278, -5.8819, 110.4357));
        // Sanur (Bali) -> Nusa Penida MUST NOT connect by land
        Assert.False(FareModels.CanConnectByLand(-8.6745, 115.2633, -8.6806, 115.4906));
        // Ketapang (Java) -> Gilimanuk (Bali) MUST NOT connect by land
        Assert.False(FareModels.CanConnectByLand(-8.1436, 114.3925, -8.1620, 114.4360));
        // Merak (Java) -> Bakauheni (Sumatra) MUST NOT connect by land
        Assert.False(FareModels.CanConnectByLand(-5.9306, 105.9936, -5.8691, 105.7524));
        // Jatinangor -> Stasiun Rancaekek (both Java) CAN connect by land
        Assert.True(FareModels.CanConnectByLand(-6.9334, 107.7722, -6.9598, 107.7568));
    }

    [Fact]
    public void Rejects_walking_over_30_minutes_and_prefers_ojek()
    {
        Assert.True(FareModels.IsWalkable(2.0));   // ~26 min <= 30 min
        Assert.False(FareModels.IsWalkable(2.5));  // ~33 min > 30 min

        var graph = new TransportGraph();
        graph.AddPlace(new Place("A", "Asal", "Jakarta", -6.1754, 106.8272, HubType.ExactLocation));
        graph.AddPlace(new Place("B", "Stasiun", "Jakarta", -6.1950, 106.8450, HubType.TrainStation));

        // 35-minute walk must be ignored so Ojek is recommended instead
        graph.AddConnection(new Connection("A", "B", TransportMode.Walk, 0m, TimeSpan.FromMinutes(35), DataQuality.Verified));
        graph.AddConnection(new Connection("A", "B", TransportMode.Ojek, 14_000m, TimeSpan.FromMinutes(11), DataQuality.Estimated));

        var routes = new ParetoJourneyPlanner().FindParetoRoutes(graph, "A", "B");

        Assert.Single(routes);
        Assert.Equal(TransportMode.Ojek, routes[0].Legs[0].Mode);
    }
}
