using RouteWise.Core.Domain;

namespace RouteWise.Application;

/// <summary>
/// Application-level service the API calls. It loads the graph, runs the
/// planner, and hands back a domain Journey. Keeps the controller thin.
/// </summary>
public interface IJourneyService
{
    Task<IReadOnlyList<Place>> GetPlacesAsync(CancellationToken ct = default);

    Task<Journey?> FindCheapestAsync(string fromPlaceId, string toPlaceId, CancellationToken ct = default);
}
