using RouteWise.Core.Domain;

namespace RouteWise.Api.Contracts;

/// <summary>What the API returns for one planned journey. A view model, not a
/// domain object, so the HTTP shape can change without touching the engine.</summary>
public sealed record JourneyResponse(
    string FromPlaceId,
    string ToPlaceId,
    decimal TotalFareRupiah,
    double TotalMinutes,
    int TransferCount,
    string OverallQuality,
    IReadOnlyList<LegResponse> Legs);

public sealed record LegResponse(
    string FromPlaceId,
    string ToPlaceId,
    string Mode,
    decimal FareRupiah,
    double Minutes,
    string FareQuality);

public static class JourneyMapper
{
    public static JourneyResponse ToResponse(Journey journey, string from, string to) =>
        new(
            from,
            to,
            journey.TotalFareRupiah,
            journey.TotalDuration.TotalMinutes,
            journey.TransferCount,
            journey.OverallQuality.ToString(),
            journey.Legs
                .Select(l => new LegResponse(
                    l.FromPlaceId,
                    l.ToPlaceId,
                    l.Mode.ToString(),
                    l.FareRupiah,
                    l.Duration.TotalMinutes,
                    l.FareQuality.ToString()))
                .ToList());
}
