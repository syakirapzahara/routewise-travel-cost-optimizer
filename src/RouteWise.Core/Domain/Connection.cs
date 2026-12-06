namespace RouteWise.Core.Domain;

/// <summary>
/// A directed edge in the transport graph: one leg you can take from
/// <see cref="FromPlaceId"/> to <see cref="ToPlaceId"/> on a single mode.
/// </summary>
public sealed record Connection(
    string FromPlaceId,
    string ToPlaceId,
    TransportMode Mode,
    /// <summary>Fare in Indonesian Rupiah for this single leg.</summary>
    decimal FareRupiah,
    /// <summary>In-vehicle time for this leg.</summary>
    TimeSpan Duration,
    /// <summary>How much we trust the fare on this leg.</summary>
    DataQuality FareQuality);
