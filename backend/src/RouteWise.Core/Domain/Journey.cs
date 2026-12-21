namespace RouteWise.Core.Domain;

/// <summary>
/// A full door-to-door trip: an ordered list of legs plus derived totals.
/// Totals are always computed from legs so they can never drift out of sync.
/// </summary>
public sealed class Journey
{
    public IReadOnlyList<Connection> Legs { get; }
    public string StrategyTag { get; }
    public string StrategyLabel { get; }
    public string? TradeoffNote { get; }

    public Journey(
        IReadOnlyList<Connection> legs,
        string strategyTag = "cheapest",
        string strategyLabel = "Termurah",
        string? tradeoffNote = null)
    {
        if (legs is null || legs.Count == 0)
            throw new ArgumentException("A journey must have at least one leg.", nameof(legs));

        Legs = legs;
        StrategyTag = strategyTag;
        StrategyLabel = strategyLabel;
        TradeoffNote = tradeoffNote;
    }

    /// <summary>Sum of priced legs' base fares in IDR.</summary>
    public decimal TotalFareRupiah => Legs.Sum(l => l.FareRupiah ?? 0m);

    /// <summary>Honest upper-bound estimate (surge, peak-hour, or commercial subclass) in IDR.</summary>
    public decimal TotalMaxFareRupiah => Legs.Sum(l =>
        l.FareRupiah is null
            ? 0m
            : Routing.FareModels.EstimateWorstCaseFareRupiah(l.Mode, l.FareRupiah.Value, l.FareQuality, l.Note));

    /// <summary>Sum of in-vehicle / walking time across all legs.</summary>
    public TimeSpan InVehicleDuration =>
        Legs.Aggregate(TimeSpan.Zero, (acc, l) => acc + l.Duration);

    /// <summary>Sum of realistic waiting/boarding buffers across all legs.</summary>
    public TimeSpan TransferBufferDuration =>
        TimeSpan.FromMinutes(Legs.Sum(l => Math.Max(0, l.BoardingBufferMinutes)));

    /// <summary>Total door-to-door duration including boarding/transfer buffers.</summary>
    public TimeSpan TotalDuration => InVehicleDuration + TransferBufferDuration;

    /// <summary>Number of times the traveller changes vehicle or service.</summary>
    public int TransferCount => Math.Max(0, Legs.Count - 1);

    /// <summary>
    /// The worst (least trusted) data quality across all legs. A journey is
    /// only as honest as its shakiest number.
    /// </summary>
    public DataQuality OverallQuality =>
        Legs.Any(l => l.FareQuality == DataQuality.Unavailable || l.FareRupiah is null) ? DataQuality.Unavailable
        : Legs.Any(l => l.FareQuality == DataQuality.Estimated) ? DataQuality.Estimated
        : DataQuality.Verified;

    public Journey WithStrategy(string tag, string label, string? tradeoffNote = null) =>
        new(Legs, tag, label, tradeoffNote);
}
