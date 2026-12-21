namespace RouteWise.Core.Domain;

/// <summary>
/// A directed edge in the transport graph: one leg from <see cref="FromPlaceId"/>
/// to <see cref="ToPlaceId"/> on a single mode.
/// FareRupiah is nullable so <see cref="DataQuality.Unavailable"/> legs are never
/// falsely priced as Rp 0 by the optimizer.
/// </summary>
public sealed record Connection(
    string FromPlaceId,
    string ToPlaceId,
    TransportMode Mode,
    decimal? FareRupiah,
    TimeSpan Duration,
    DataQuality FareQuality,
    string? Note = null,
    string? FareSystem = null,
    decimal? ContinuationFareRupiah = null,
    IReadOnlyList<double[]>? Geometry = null,
    IReadOnlyList<string>? ViaPlaceIds = null,
    int BoardingBufferMinutes = 0);


