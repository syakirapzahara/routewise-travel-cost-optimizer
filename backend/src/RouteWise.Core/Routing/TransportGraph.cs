using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// The national transport network as a case-insensitive directed graph.
/// Built once, cached, and queried concurrently across requests.
/// Supports non-mutating overlay lookup for per-request virtual origin/destination nodes.
/// </summary>
public sealed class TransportGraph
{
    private readonly Dictionary<string, Place> _places = new(StringComparer.OrdinalIgnoreCase);
    private readonly Dictionary<string, List<Connection>> _outgoing = new(StringComparer.OrdinalIgnoreCase);

    public void AddPlace(Place place)
    {
        ArgumentNullException.ThrowIfNull(place);
        _places[place.Id] = place;
        if (!_outgoing.ContainsKey(place.Id))
            _outgoing[place.Id] = new List<Connection>();
    }

    public void AddConnection(Connection connection)
    {
        ArgumentNullException.ThrowIfNull(connection);

        if (!_places.ContainsKey(connection.FromPlaceId))
            throw new InvalidOperationException($"Unknown origin place '{connection.FromPlaceId}'.");
        if (!_places.ContainsKey(connection.ToPlaceId))
            throw new InvalidOperationException($"Unknown destination place '{connection.ToPlaceId}'.");
        if (connection.FareRupiah is < 0m)
            throw new ArgumentOutOfRangeException(nameof(connection), "Fare cannot be negative.");
        if (connection.Duration < TimeSpan.Zero)
            throw new ArgumentOutOfRangeException(nameof(connection), "Duration cannot be negative.");

        _outgoing[connection.FromPlaceId].Add(connection);
    }

    public Place GetPlace(string id) => _places[id];

    public bool TryGetPlace(string id, out Place? place) => _places.TryGetValue(id, out place);

    public bool HasPlace(string id) => _places.ContainsKey(id);

    public IReadOnlyCollection<Place> Places => _places.Values;

    /// <summary>Legs you can take leaving a given place.</summary>
    public IReadOnlyList<Connection> ConnectionsFrom(string placeId) =>
        _outgoing.TryGetValue(placeId, out var list) ? list : Array.Empty<Connection>();
}
