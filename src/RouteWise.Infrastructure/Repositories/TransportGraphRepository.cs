using Microsoft.EntityFrameworkCore;
using RouteWise.Core.Domain;
using RouteWise.Core.Routing;
using RouteWise.Infrastructure.Persistence;

namespace RouteWise.Infrastructure.Repositories;

/// <summary>
/// Reads places and connections from SQL Server (via EF Core) and assembles
/// the Core <see cref="TransportGraph"/>. This is the one place that touches
/// the database for routing; everything above it works on the domain graph.
/// </summary>
public sealed class TransportGraphRepository : ITransportGraphRepository
{
    private readonly RouteWiseDbContext _db;

    public TransportGraphRepository(RouteWiseDbContext db)
    {
        _db = db;
    }

    public async Task<TransportGraph> LoadGraphAsync(CancellationToken cancellationToken = default)
    {
        var graph = new TransportGraph();

        var places = await _db.Places
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        foreach (var p in places)
        {
            graph.AddPlace(new Place(p.Id, p.Name, p.City, p.Latitude, p.Longitude));
        }

        var connections = await _db.Connections
            .AsNoTracking()
            .ToListAsync(cancellationToken);

        foreach (var c in connections)
        {
            graph.AddConnection(new Connection(
                c.FromPlaceId,
                c.ToPlaceId,
                c.Mode,
                c.FareRupiah,
                TimeSpan.FromMinutes(c.DurationMinutes),
                c.FareQuality));
        }

        return graph;
    }
}
