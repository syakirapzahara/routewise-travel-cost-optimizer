namespace RouteWise.Core.Domain;

/// <summary>
/// A full door-to-door trip: an ordered list of legs plus its totals.
/// Totals are derived from the legs, never set independently.
/// </summary>
public sealed class Journey
{
    public IReadOnlyList<Connection> Legs { get; }

    public Journey(IReadOnlyList<Connection> legs)
    {
        if (legs is null || legs.Count == 0)
            throw new ArgumentException("A journey must have at least one leg.", nameof(legs));
        Legs = legs;
    }

    /// <summary>Sum of every leg's fare.</summary>
    public decimal TotalFareRupiah => Legs.Sum(l => l.FareRupiah);

    /// <summary>Sum of every leg's duration. (Waiting time is added later.)</summary>
    public TimeSpan TotalDuration =>
        Legs.Aggregate(TimeSpan.Zero, (acc, l) => acc + l.Duration);

    /// <summary>Number of times the traveller changes vehicle.</summary>
    public int TransferCount => Math.Max(0, Legs.Count - 1);

    /// <summary>
    /// The worst (least trusted) data quality across all legs. A journey is
    /// only as honest as its shakiest number.
    /// </summary>
    public DataQuality OverallQuality =>
        Legs.Any(l => l.FareQuality == DataQuality.Unavailable) ? DataQuality.Unavailable
        : Legs.Any(l => l.FareQuality == DataQuality.Estimated) ? DataQuality.Estimated
        : DataQuality.Verified;
}
