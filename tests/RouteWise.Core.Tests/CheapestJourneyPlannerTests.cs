using RouteWise.Core.Domain;
using RouteWise.Core.Routing;
using Xunit;

namespace RouteWise.Core.Tests;

public class CheapestJourneyPlannerTests
{
    private static TransportGraph BuildDiamond()
    {
        // A → B → D   (cheap but slow)
        // A → C → D   (expensive)
        var graph = new TransportGraph();
        foreach (var id in new[] { "A", "B", "C", "D" })
            graph.AddPlace(new Place(id, id, id, 0, 0));

        graph.AddConnection(new Connection("A", "B", TransportMode.Train, 100m, TimeSpan.FromHours(5), DataQuality.Verified));
        graph.AddConnection(new Connection("B", "D", TransportMode.Bus,   50m,  TimeSpan.FromHours(4), DataQuality.Estimated));
        graph.AddConnection(new Connection("A", "C", TransportMode.Flight,800m, TimeSpan.FromHours(1), DataQuality.Estimated));
        graph.AddConnection(new Connection("C", "D", TransportMode.Bus,   40m,  TimeSpan.FromHours(1), DataQuality.Estimated));

        return graph;
    }

    [Fact]
    public void Finds_the_cheapest_path_not_the_fewest_hops()
    {
        var planner = new CheapestJourneyPlanner();

        var journey = planner.FindBest(BuildDiamond(), "A", "D");

        Assert.NotNull(journey);
        Assert.Equal(150m, journey!.TotalFareRupiah);       // A→B→D = 100 + 50
        Assert.Equal(2, journey.Legs.Count);
        Assert.Equal("B", journey.Legs[0].ToPlaceId);
    }

    [Fact]
    public void Returns_null_when_no_path_exists()
    {
        var graph = new TransportGraph();
        graph.AddPlace(new Place("A", "A", "A", 0, 0));
        graph.AddPlace(new Place("Z", "Z", "Z", 0, 0));

        var journey = new CheapestJourneyPlanner().FindBest(graph, "A", "Z");

        Assert.Null(journey);
    }

    [Fact]
    public void Returns_null_for_unknown_place()
    {
        var journey = new CheapestJourneyPlanner().FindBest(BuildDiamond(), "A", "NOPE");
        Assert.Null(journey);
    }

    [Fact]
    public void Journey_overall_quality_is_the_worst_leg()
    {
        var journey = new CheapestJourneyPlanner().FindBest(BuildDiamond(), "A", "D");

        // A→B is Verified, B→D is Estimated → overall Estimated.
        Assert.Equal(DataQuality.Estimated, journey!.OverallQuality);
    }
}
