using RouteWise.Core.Routing;

namespace RouteWise.Infrastructure.Repositories;

/// <summary>
/// Loads the transport graph from the data store. The service layer depends
/// on this interface, not on EF Core, so the storage can be swapped.
/// </summary>
public interface ITransportGraphRepository
{
    /// <summary>Build the in-memory graph from all places and connections.</summary>
    Task<TransportGraph> LoadGraphAsync(CancellationToken cancellationToken = default);
}
