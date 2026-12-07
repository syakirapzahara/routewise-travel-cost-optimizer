using RouteWise.Core.Domain;
using RouteWise.Core.Routing;
using RouteWise.Infrastructure.Repositories;

namespace RouteWise.Application;

/// <summary>
/// Default journey service: loads the graph from the repository, then runs the
/// injected planner. The repository and planner are both interfaces, so this
/// class never touches EF Core or a concrete algorithm directly.
/// </summary>
public sealed class JourneyService : IJourneyService
{
    private readonly ITransportGraphRepository _graphRepository;
    private readonly IJourneyPlanner _planner;

    public JourneyService(ITransportGraphRepository graphRepository, IJourneyPlanner planner)
    {
        _graphRepository = graphRepository;
        _planner = planner;
    }

    public async Task<IReadOnlyList<Place>> GetPlacesAsync(CancellationToken ct = default)
    {
        var graph = await _graphRepository.LoadGraphAsync(ct);
        return graph.Places.ToList();
    }

    public async Task<Journey?> FindCheapestAsync(string fromPlaceId, string toPlaceId, CancellationToken ct = default)
    {
        var graph = await _graphRepository.LoadGraphAsync(ct);
        return _planner.FindBest(graph, fromPlaceId, toPlaceId);
    }
}
