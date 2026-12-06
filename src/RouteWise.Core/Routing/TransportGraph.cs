using RouteWise.Core.Domain;

namespace RouteWise.Core.Routing;

/// <summary>
/// The national transport network as a directed graph. Places are nodes,
/// connections are edges. Built once, queried many times.
/// </summary>
public sealed class TransportGraph
{
    private readonly Dictionary<string, Place> _places = new();
    private readonly Dictionary<string, List<Connection>> _outgoing = new();

    public void AddPlace(Place place)
    {
        _places[place.Id] = place;
        if (!_outgoing.ContainsKey(place.Id))
            _outgoing[place.Id] = new List<Connection>();
    }

    public void AddConnection(Connection connection)
    {
        if (!_places.ContainsKey(connection.FromPlaceId))
            throw new InvalidOperationException($"Unknown origin place '{connection.FromPlaceId}'.");
        if (!_places.ContainsKey(connection.ToPlaceId))
            throw new InvalidOperationException($"Unknown destination place '{connection.ToPlaceId}'.");

        _outgoing[connection.FromPlaceId].Add(connection);
    }

    public Place GetPlace(string id) => _places[id];

    public bool HasPlace(string id) => _places.ContainsKey(id);

    public IReadOnlyCollection<Place> Places => _places.Values;

    /// <summary>Legs you can take leaving a given place.</summary>
    public IReadOnlyList<Connection> ConnectionsFrom(string placeId) =>
        _outgoing.TryGetValue(placeId, out var list) ? list : Array.Empty<Connection>();
}
