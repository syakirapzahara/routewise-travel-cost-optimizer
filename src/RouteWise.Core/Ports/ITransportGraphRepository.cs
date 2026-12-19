using RouteWise.Core.Domain;
using RouteWise.Core.Routing;

namespace RouteWise.Core.Ports;

/// <summary>
/// Outbound port for loading the transport network from persistence.
/// Defined in Core so Application and Core never depend on Infrastructure.
/// </summary>
public interface ITransportGraphRepository
{
    Task<TransportGraph> LoadGraphAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<Place>> GetPlacesAsync(CancellationToken cancellationToken = default);
}
