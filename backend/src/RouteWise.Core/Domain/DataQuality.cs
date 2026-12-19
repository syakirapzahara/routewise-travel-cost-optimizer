namespace RouteWise.Core.Domain;

/// <summary>
/// How much we trust a price or schedule. A first-class concept: the app
/// must never show an invented number as if it were real.
/// </summary>
public enum DataQuality
{
    /// <summary>From an official feed (e.g. GTFS). Trustworthy.</summary>
    Verified,

    /// <summary>Computed from distance + a published fare model. A best guess.</summary>
    Estimated,

    /// <summary>No reliable source exists. Shown, but never priced as fact.</summary>
    Unavailable
}
