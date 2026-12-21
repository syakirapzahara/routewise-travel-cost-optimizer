using RouteWise.Core.Domain;
using RouteWise.Core.Routing;
using Xunit;

namespace RouteWise.Core.Tests;

public class CheapestJourneyPlannerTests
{
    private static TransportGraph BuildDiamond()
    {
        var graph = new TransportGraph();
        foreach (var id in new[] { "A", "B", "C", "D" })
            graph.AddPlace(new Place(id, id, id, 0, 0, HubType.TrainStation));

        graph.AddConnection(new Connection("A", "B", TransportMode.Train, 100m, TimeSpan.FromHours(5), DataQuality.Verified));
        graph.AddConnection(new Connection("B", "D", TransportMode.Bus, 50m, TimeSpan.FromHours(4), DataQuality.Estimated));
        graph.AddConnection(new Connection("A", "C", TransportMode.Flight, 800m, TimeSpan.FromHours(1), DataQuality.Estimated));
        graph.AddConnection(new Connection("C", "D", TransportMode.Bus, 40m, TimeSpan.FromHours(1), DataQuality.Estimated));

        return graph;
    }

    [Fact]
    public void Finds_the_cheapest_path_not_the_fewest_hops()
    {
        var planner = new CheapestJourneyPlanner();
        var journey = planner.FindBest(BuildDiamond(), "A", "D");

        Assert.NotNull(journey);
        Assert.Equal(150m, journey!.TotalFareRupiah);
        Assert.Equal(2, journey.Legs.Count);
        Assert.Equal("B", journey.Legs[0].ToPlaceId);
    }

    [Fact]
    public void Matches_place_ids_case_insensitively()
    {
        var journey = new CheapestJourneyPlanner().FindBest(BuildDiamond(), "a", "d");
        Assert.NotNull(journey);
        Assert.Equal(150m, journey!.TotalFareRupiah);
    }

    [Fact]
    public void Returns_null_when_origin_equals_destination()
    {
        var journey = new CheapestJourneyPlanner().FindBest(BuildDiamond(), "A", "A");
        Assert.Null(journey);
    }

    [Fact]
    public void Skips_unavailable_fare_legs_instead_of_treating_as_free()
    {
        var graph = BuildDiamond();
        graph.AddConnection(new Connection("A", "D", TransportMode.Bus, null, TimeSpan.FromHours(2), DataQuality.Unavailable));

        var journey = new CheapestJourneyPlanner().FindBest(graph, "A", "D");

        Assert.NotNull(journey);
        Assert.Equal(150m, journey!.TotalFareRupiah);
        Assert.NotEqual(DataQuality.Unavailable, journey.OverallQuality);
    }

    [Fact]
    public void Returns_null_when_no_path_exists()
    {
        var graph = new TransportGraph();
        graph.AddPlace(new Place("A", "A", "A", 0, 0, HubType.TrainStation));
        graph.AddPlace(new Place("Z", "Z", "Z", 0, 0, HubType.TrainStation));

        var journey = new CheapestJourneyPlanner().FindBest(graph, "A", "Z");
        Assert.Null(journey);
    }

    [Fact]
    public void Journey_overall_quality_is_the_worst_leg()
    {
        var journey = new CheapestJourneyPlanner().FindBest(BuildDiamond(), "A", "D");
        Assert.Equal(DataQuality.Estimated, journey!.OverallQuality);
    }
}
