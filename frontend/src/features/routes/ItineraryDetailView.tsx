import { ChevronLeft } from 'lucide-react';
import { ModeIcon } from '../../components/ModeIcon';
import { QualityBadge } from '../../components/QualityBadge';
import { HUB_TYPE_LABELS, MODE_STYLES } from '../../config/transitConfig';
import type { JourneyOption, PlacePoint, TransportMode } from '../../types/transit';
import { formatDuration, formatRupiah } from '../../utils/format';

interface ItineraryDetailViewProps {
  journey: JourneyOption | null;
  placesById: Map<string, PlacePoint>;
  highlightedLeg: number;
  loading: boolean;
  onCollapse: () => void;
  onHoverLeg: (legIdx: number) => void;
  onFocusLeg: (legIdx: number) => void;
}

function getStopBadge(place: PlacePoint | undefined): string {
  if (!place) return '';
  if (place.isCustom) return 'PIN';
  return HUB_TYPE_LABELS[place.hubType] || place.code;
}

export function ItineraryDetailView({
  journey,
  placesById,
  highlightedLeg,
  loading,
  onCollapse,
  onHoverLeg,
  onFocusLeg,
}: ItineraryDetailViewProps) {
  if (loading && !journey) {
    return (
      <div className="h-full flex flex-col bg-white">
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div className="h-4 w-36 rounded bg-slate-200 animate-pulse" />
          <div className="h-6 w-6 rounded-lg bg-slate-100 animate-pulse" />
        </div>
        <div className="p-4 space-y-3 animate-pulse">
          <div className="h-24 rounded-2xl bg-slate-100" />
          <div className="h-28 rounded-xl bg-slate-50" />
          <div className="h-28 rounded-xl bg-slate-50" />
        </div>
      </div>
    );
  }

  if (!journey) {
    return (
      <div className="h-full flex flex-col bg-white">
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="text-[13.5px] font-bold text-[#111922]">Rincian Door-to-Door</h2>
            <p className="text-[11px] text-slate-400">Pilih rute di sebelah kiri</p>
          </div>
          <button
            type="button"
            onClick={onCollapse}
            title="Sembunyikan rincian"
            aria-label="Sembunyikan rincian"
            className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 grid place-items-center cursor-pointer transition"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>
        <div className="p-6 text-center text-[12.5px] text-slate-500">
          Belum ada rute terpilih untuk ditampilkan.
        </div>
      </div>
    );
  }

  const lastLeg = journey.legs[journey.legs.length - 1];
  const destPlace = placesById.get(lastLeg.toPlaceId);

  // Cost share per mode
  const modeTotals = new Map<TransportMode, number>();
  for (const leg of journey.legs) {
    if (leg.fareRupiah <= 0) continue;
    modeTotals.set(leg.mode, (modeTotals.get(leg.mode) ?? 0) + leg.fareRupiah);
  }
  const costEntries = Array.from(modeTotals.entries()).sort((a, b) => b[1] - a[1]);

  const counts = { Verified: 0, Estimated: 0, Unavailable: 0 };
  journey.legs.forEach((l) => {
    counts[l.fareQuality] += 1;
  });
  const qualityParts = (['Verified', 'Estimated', 'Unavailable'] as const)
    .filter((k) => counts[k] > 0)
    .map((k) => `${counts[k]} ${k}`);

  return (
    <div className="h-full flex flex-col bg-[#fbfcfd] min-h-0">
      {/* Clean Sticky Inspector Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0 bg-white">
        <div className="min-w-0">
          <h2 className="text-[12.5px] font-bold text-[#0f1722] leading-tight">
            Rincian Door-to-Door
          </h2>
          <p className="text-[10px] text-slate-400 mt-0.5 truncate">
            {journey.strategyLabel} · klik segmen untuk fokus peta
          </p>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <QualityBadge quality={journey.overallQuality} compact />
          <button
            type="button"
            onClick={onCollapse}
            title="Sembunyikan panel rincian untuk memperluas peta"
            aria-label="Sembunyikan panel rincian"
            className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 grid place-items-center cursor-pointer transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 min-h-0">
        {/* Compact Summary + Cost Proportion Bar */}
        <div className="rounded-xl bg-white border border-slate-200/80 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <div className="flex items-baseline justify-between gap-2">
            <div>
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Estimasi
              </span>
              <span className="text-[17.5px] font-bold tracking-[-0.025em] text-[#0f1722] tabular-nums">
                {formatRupiah(journey.totalFareRupiah)}
              </span>
            </div>
            <div className="text-right tabular-nums">
              <span className="text-[13px] font-bold text-[#0f1722] block">
                {formatDuration(journey.totalMinutes)}
              </span>
              <span className="text-[10px] text-slate-500">
                {journey.transferBufferMinutes > 0
                  ? `${formatDuration(journey.inVehicleMinutes)} + ${formatDuration(journey.transferBufferMinutes)} tunggu`
                  : `${journey.transferCount}× transit`}
              </span>
            </div>
          </div>

          {costEntries.length > 0 && journey.totalFareRupiah > 0 && (
            <div className="mt-2.5 pt-2 border-t border-slate-100">
              <div className="flex h-1.5 rounded-full overflow-hidden gap-0.5 bg-slate-100">
                {costEntries.map(([mode, fare]) => {
                  const style = MODE_STYLES[mode];
                  const pct = Math.max(6, Math.round((fare / journey.totalFareRupiah) * 100));
                  return (
                    <div
                      key={mode}
                      style={{ flex: `${pct} 1 0`, backgroundColor: style.color }}
                      className="h-full rounded-full"
                      title={`${style.label}: ${formatRupiah(fare)} (${pct}%)`}
                    />
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 mt-1.5 text-[10px] font-medium text-slate-600">
                {costEntries.map(([mode, fare]) => {
                  const style = MODE_STYLES[mode];
                  const pct = Math.round((fare / journey.totalFareRupiah) * 100);
                  return (
                    <span key={mode} className="inline-flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: style.color }} />
                      <span>
                        {style.label} {pct}%
                      </span>
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Clean, Breathable Vertical Transit Timeline */}
        <div className="space-y-0">
          {journey.legs.map((leg, idx) => {
            const style = MODE_STYLES[leg.mode];
            const fromPlace = placesById.get(leg.fromPlaceId);
            const toPlace = placesById.get(leg.toPlaceId);
            const isHighlighted = highlightedLeg === idx;

            return (
              <div
                key={`${leg.fromPlaceId}-${leg.toPlaceId}-${idx}`}
                onMouseEnter={() => onHoverLeg(idx)}
                onMouseLeave={() => onHoverLeg(-1)}
                onClick={() => onFocusLeg(idx)}
                className={`grid grid-cols-[20px_1fr] gap-2 px-1.5 py-1 -mx-1.5 rounded-lg cursor-pointer transition ${
                  isHighlighted ? 'bg-[#e9f3f4]/80' : 'hover:bg-slate-100/60'
                }`}
              >
                {/* Vertical Track + Numbered Step */}
                <div className="flex flex-col items-center">
                  {idx === 0 ? (
                    <span className="w-2.5 h-2.5 rounded-full border-2 border-[#0d5259] bg-white mt-1 shrink-0" />
                  ) : (
                    <span
                      title={`Titik transit #${idx} di peta`}
                      className="w-4 h-4 rounded-full border-[1.5px] border-[#0f1722] bg-white text-[#0f1722] font-mono text-[9px] font-bold grid place-items-center mt-0.5 shrink-0"
                    >
                      {idx}
                    </span>
                  )}
                  <span
                    className="flex-1 min-h-[34px] my-1 rounded-full"
                    style={
                      style.dashArray
                        ? { borderLeft: `2px dashed ${style.color}`, width: 0 }
                        : { backgroundColor: style.color, width: 2 }
                    }
                  />
                </div>

                {/* Stop Header + Crisp Mode-Accented Leg Card */}
                <div className="pb-2.5 min-w-0">
                  <div className="flex items-start justify-between gap-1.5">
                    <div className="min-w-0">
                      <div className="text-[11.5px] font-bold text-[#0f1722] leading-snug">
                        {fromPlace?.name || leg.fromPlaceId}
                      </div>
                      {fromPlace?.address && (
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                          {fromPlace.address}
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0 mt-0.5">
                      {getStopBadge(fromPlace)}
                    </span>
                  </div>

                  {/* Leg Detail Card */}
                  <div
                    className="mt-1.5 rounded-lg border border-slate-200/85 bg-white p-2.5 pl-2.5 flex items-start justify-between gap-2 shadow-[0_1px_2px_rgba(15,23,42,0.025)]"
                    style={{ borderLeftWidth: 3, borderLeftColor: style.color }}
                  >
                    <div className="flex items-start gap-2 min-w-0">
                      <span
                        className="w-5 h-5 rounded-md grid place-items-center shrink-0 mt-0.5"
                        style={{ backgroundColor: style.bg, color: style.color }}
                      >
                        <ModeIcon mode={leg.mode} className="w-3 h-3" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-[#0f1722] leading-snug">
                          {style.label} → {toPlace?.name || leg.toPlaceId}
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                          <span className="font-semibold text-slate-700 tabular-nums">
                            {formatDuration(leg.minutes)}
                          </span>
                          {leg.boardingBufferMinutes > 0 && (
                            <span> (+{leg.boardingBufferMinutes}m tunggu)</span>
                          )}
                          {leg.note && <span> · {leg.note}</span>}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0 space-y-1">
                      <div className="text-[11.5px] font-bold text-[#0f1722] tabular-nums">
                        {formatRupiah(leg.fareRupiah)}
                      </div>
                      <QualityBadge quality={leg.fareQuality} compact />
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Final Destination Stop */}
          <div className="grid grid-cols-[20px_1fr] gap-2 px-1.5 pt-0.5 -mx-1.5 items-start">
            <div className="flex justify-center pt-1">
              <span className="w-2.5 h-2.5 rounded-full bg-[#c4512b] ring-[3px] ring-[#c4512b]/15" />
            </div>
            <div className="flex items-start justify-between gap-1.5 min-w-0">
              <div className="min-w-0">
                <div className="text-[11.5px] font-bold text-[#111922] leading-snug">
                  {destPlace?.name || lastLeg.toPlaceId}
                </div>
                {destPlace?.address && (
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                    {destPlace.address}
                  </div>
                )}
              </div>
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#fdf0eb] text-[#c4512b] shrink-0">
                {getStopBadge(destPlace)}
              </span>
            </div>
          </div>
        </div>

        {/* Honest Audit Note */}
        <div className="pt-2.5 border-t border-slate-100 text-[10.5px] text-slate-500 leading-relaxed">
          {journey.overallQuality === 'Verified'
            ? 'Seluruh segmen perjalanan ini menggunakan tarif resmi terverifikasi.'
            : `Audit data: ${qualityParts.join(', ')}. Kualitas rute keseluruhan mengikuti segmen terlemah (${journey.overallQuality}).`}
        </div>
      </div>
    </div>
  );
}
