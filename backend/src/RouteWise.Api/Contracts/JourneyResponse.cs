using RouteWise.Application.Models;
using RouteWise.Core.Domain;

namespace RouteWise.Api.Contracts;

public sealed record JourneyResponse(
    string FromPlaceId,
    string ToPlaceId,
    decimal TotalFareRupiah,
    decimal TotalMaxFareRupiah,
    double InVehicleMinutes,
    double TransferBufferMinutes,
    double TotalMinutes,
    int TransferCount,
    string OverallQuality,
    string StrategyTag,
    string StrategyLabel,
    string? TradeoffNote,
    IReadOnlyList<LegResponse> Legs);

public sealed record LegResponse(
    string FromPlaceId,
    string ToPlaceId,
    string Mode,
    decimal? FareRupiah,
    decimal? FareMaxRupiah,
    double Minutes,
    int BoardingBufferMinutes,
    string FareQuality,
    string? Note,
    IReadOnlyList<double[]>? Geometry,
    IReadOnlyList<string>? ViaPlaceIds);

public sealed record JourneyPlanResponse(
    PlaceResponse Origin,
    PlaceResponse Destination,
    bool UsedLiveRoadRouter,
    IReadOnlyList<JourneyResponse> Journeys);

public static class JourneyMapper
{
    public static JourneyResponse ToResponse(Journey journey, string from, string to) =>
        new(
            from,
            to,
            journey.TotalFareRupiah,
            journey.TotalMaxFareRupiah,
            journey.InVehicleDuration.TotalMinutes,
            journey.TransferBufferDuration.TotalMinutes,
            journey.TotalDuration.TotalMinutes,
            journey.TransferCount,
            journey.OverallQuality.ToString(),
            journey.StrategyTag,
            journey.StrategyLabel,
            journey.TradeoffNote,
            journey.Legs
                .Select(l => new LegResponse(
                    l.FromPlaceId,
                    l.ToPlaceId,
                    l.Mode.ToString(),
                    l.FareRupiah,
                    l.FareRupiah is null
                        ? null
                        : Core.Routing.FareModels.EstimateWorstCaseFareRupiah(l.Mode, l.FareRupiah.Value, l.FareQuality, l.Note),
                    l.Duration.TotalMinutes,
                    l.BoardingBufferMinutes,
                    l.FareQuality.ToString(),
                    l.Note,
                    l.Geometry,
                    l.ViaPlaceIds))
                .ToList());

    public static JourneyPlanResponse ToPlanResponse(JourneyPlanResult result) =>
        new(
            PlaceMapper.ToResponse(result.Origin),
            PlaceMapper.ToResponse(result.Destination),
            result.UsedLiveRoadRouter,
            result.Journeys.Select(j => ToResponse(j, result.Origin.Id, result.Destination.Id)).ToList());
}
