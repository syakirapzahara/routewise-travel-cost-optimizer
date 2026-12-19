using Microsoft.EntityFrameworkCore;
using RouteWise.Core.Domain;
using RouteWise.Core.Ports;
using RouteWise.Core.Routing;

namespace RouteWise.Infrastructure.Persistence.Repositories;

/// <summary>
/// EF Core implementation of <see cref="ITransportGraphRepository"/>.
/// Separates lightweight Place listing from full graph hydration.
/// </summary>
public sealed class TransportGraphRepository : ITransportGraphRepository
{
    private readonly RouteWiseDbContext _db;

    public TransportGraphRepository(RouteWiseDbContext db)
    {
        _db = db;
    }

    public async Task<IReadOnlyList<Place>> GetPlacesAsync(CancellationToken cancellationToken = default)
    {
        var entities = await _db.Places
            .AsNoTracking()
            .OrderBy(p => p.City)
            .ThenBy(p => p.Name)
            .ToListAsync(cancellationToken);

        return entities
            .Select(p => new Place(p.Id, p.Name, p.City, p.Latitude, p.Longitude, p.HubType, p.Address))
            .ToList();
    }

    public async Task<TransportGraph> LoadGraphAsync(CancellationToken cancellationToken = default)
    {
        var graph = new TransportGraph();

        var places = await _db.Places.AsNoTracking().ToListAsync(cancellationToken);
        foreach (var p in places)
        {
            graph.AddPlace(new Place(p.Id, p.Name, p.City, p.Latitude, p.Longitude, p.HubType, p.Address));
        }

        var connections = await _db.Connections.AsNoTracking().ToListAsync(cancellationToken);
        foreach (var c in connections)
        {
            graph.AddConnection(new Connection(
                c.FromPlaceId,
                c.ToPlaceId,
                c.Mode,
                c.FareRupiah,
                TimeSpan.FromMinutes(c.DurationMinutes),
                c.FareQuality,
                c.Note,
                c.FareSystem,
                c.ContinuationFareRupiah));
        }

        return graph;
    }
}
