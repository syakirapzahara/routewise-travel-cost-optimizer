import { memo } from 'react';
import { AlertTriangle, CheckCircle2, ChevronLeft } from 'lucide-react';
import { ModeIcon } from '../../components/ModeIcon';
import { HUB_TYPE_LABELS, MODE_STYLES } from '../../config/transitConfig';
import type { JourneyLeg, JourneyOption, PlacePoint, TransportMode } from '../../types/transit';
import { formatDuration, formatFareRange, formatRupiah } from '../../utils/format';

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
  if (place.isCustom) return 'Titik Anda';
  return HUB_TYPE_LABELS[place.hubType] || place.code;
}

function getActionHeadline(leg: JourneyLeg): string {
  const note = (leg.note ?? '').toLowerCase();
  switch (leg.mode) {
    case 'Walk':
      return 'Jalan kaki';
    case 'Ojek':
      return 'Pesan Ojek Online';
    case 'MRT':
      return 'Naik MRT Jakarta';
    case 'LRT':
      return 'Naik LRT Jabodebek';
    case 'TransJakarta':
      return 'Naik TransJakarta';
    case 'KRL':
      if (note.includes('commuter line bandung')) return 'Naik Commuter Line Bandung Raya';
      if (note.includes('jogja')) return 'Naik KRL Jogja–Solo';
      return 'Naik KRL Commuter Line';
    case 'Shuttle':
      return 'Naik Shuttle / Travel';
    case 'Bus':
      if (note.includes('angkot')) return 'Naik Angkot / DAMRI';
      if (note.includes('trans metro')) return 'Naik Bus Kota / DAMRI';
      return 'Naik Bus AKAP';
    case 'Train':
      if (note.includes('ka bandara')) return 'Naik Kereta Bandara';
      return 'Naik Kereta KAI';
    case 'Whoosh':
      return 'Naik Kereta Cepat Whoosh';
    case 'Ferry':
      if (note.includes('fast boat')) return 'Naik Fast Boat';
      if (note.includes('kapal cepat') || note.includes('express')) return 'Naik Kapal Cepat';
      return 'Naik Kapal Feri ASDP';
    case 'Flight':
      return 'Terbang dengan Pesawat';
  }
}

function getBufferInstruction(leg: JourneyLeg): string | null {
  if (leg.boardingBufferMinutes <= 0) return null;
  if (leg.mode === 'Ojek') return `±${leg.boardingBufferMinutes} mnt tunggu jemput`;
  if (leg.mode === 'Flight') return `check-in ${leg.boardingBufferMinutes} mnt sebelum terbang`;
  if (leg.mode === 'Train' || leg.mode === 'Whoosh' || leg.mode === 'Ferry') {
    return `datang ${leg.boardingBufferMinutes} mnt lebih awal`;
  }
  return `+${leg.boardingBufferMinutes} mnt waktu tunggu`;
}

export const ItineraryDetailView = memo(function ItineraryDetailView({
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
      <div className="h-full flex flex-col bg-[#fbfcfd]">
        <div className="px-4 py-3 border-b border-slate-200/80 bg-white flex items-center justify-between">
          <div className="h-4 w-36 rounded bg-slate-200 animate-pulse" />
          <div className="h-6 w-6 rounded-md bg-slate-100 animate-pulse" />
        </div>
        <div className="p-4 space-y-3 animate-pulse">
          <div className="h-24 rounded-xl bg-white border border-slate-100" />
          <div className="h-28 rounded-xl bg-white border border-slate-100" />
          <div className="h-28 rounded-xl bg-white border border-slate-100" />
        </div>
      </div>
    );
  }

  if (!journey) {
    return (
      <div className="h-full flex flex-col bg-[#fbfcfd]">
        <div className="px-4 py-3 border-b border-slate-200/80 bg-white flex items-center justify-between">
          <div>
            <h2 className="text-[13px] font-bold text-[#0f1722]">Panduan Perjalanan</h2>
            <p className="text-[10.5px] text-slate-400">Pilih rute di sebelah kiri</p>
          </div>
          <button
            type="button"
            onClick={onCollapse}
            title="Sembunyikan panel panduan"
            aria-label="Sembunyikan panel panduan"
            className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 grid place-items-center cursor-pointer transition"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="p-6 text-center text-[12px] text-slate-500">
          Pilih salah satu opsi rute untuk melihat langkah perjalanan lengkapnya.
        </div>
      </div>
    );
  }

  const lastLeg = journey.legs[journey.legs.length - 1];
  const destPlace = placesById.get(lastLeg.toPlaceId);

  const hasVolatileFare = journey.totalMaxFareRupiah > journey.totalFareRupiah;
  const hasPsoTrain = journey.legs.some(
    (l) => l.mode === 'Train' && (l.note ?? '').toLowerCase().includes('pso')
  );
  const hasOjek = journey.legs.some((l) => l.mode === 'Ojek');
  const hasFlight = journey.legs.some((l) => l.mode === 'Flight');

  // Cost share per mode (normal baseline)
  const modeTotals = new Map<TransportMode, number>();
  for (const leg of journey.legs) {
    if (leg.fareRupiah <= 0) continue;
    modeTotals.set(leg.mode, (modeTotals.get(leg.mode) ?? 0) + leg.fareRupiah);
  }
  const costEntries = Array.from(modeTotals.entries()).sort((a, b) => b[1] - a[1]);

  // Build concise, honest worst-case explanation so user NEVER gets false hope
  const riskFactors: string[] = [];
  if (hasOjek) riskFactors.push('ojek online saat hujan/jam sibuk');
  if (hasFlight) riskFactors.push('tiket pesawat & bagasi saat high season');
  if (hasPsoTrain) riskFactors.push('kuota kereta PSO yang cepat habis saat akhir pekan');
  if (!hasPsoTrain && journey.legs.some((l) => l.mode === 'Train' || l.mode === 'Whoosh')) {
    riskFactors.push('subkelas kereta saat akhir pekan/pesan mendadak');
  }
  if (journey.legs.some((l) => l.mode === 'Bus' || l.mode === 'Shuttle')) {
    riskFactors.push('tarif bus/shuttle saat hari libur');
  }

  return (
    <div className="h-full flex flex-col bg-[#fbfcfd] min-h-0">
      {/* Clean Sticky Header */}
      <div className="px-3.5 py-2.5 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0 bg-white">
        <div className="min-w-0">
          <h2 className="text-[13px] font-bold text-[#0f1722] leading-tight">
            Panduan Door-to-Door
          </h2>
          <p className="text-[10.5px] text-slate-400 mt-0.5 truncate">
            {journey.strategyLabel} · {journey.legs.length} langkah · klik langkah untuk fokus peta
          </p>
        </div>

        <button
          type="button"
          onClick={onCollapse}
          title="Sembunyikan panel untuk memperluas peta"
          aria-label="Sembunyikan panel panduan"
          className="w-6 h-6 rounded-md border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 grid place-items-center cursor-pointer transition shrink-0"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3.5 min-h-0">
        {/* Budget & Worst-Case Scenario Overview Card */}
        <div className="rounded-xl bg-white border border-slate-200/85 p-3 shadow-[0_1px_2px_rgba(15,23,42,0.03)] space-y-2.5">
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                {hasVolatileFare ? 'Estimasi Normal' : 'Total Tarif Tetap'}
              </span>
              <span className="text-[17px] font-bold tracking-[-0.025em] text-[#0f1722] tabular-nums block mt-0.5">
                {formatRupiah(journey.totalFareRupiah)}
              </span>
            </div>

            <div className="text-right">
              <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                {hasVolatileFare ? 'Skenario Ramai (Max)' : 'Total Waktu'}
              </span>
              {hasVolatileFare ? (
                <span className="text-[15.5px] font-bold tracking-[-0.02em] text-[#9a5508] tabular-nums block mt-0.5">
                  s/d {formatRupiah(journey.totalMaxFareRupiah)}
                </span>
              ) : (
                <span className="text-[14px] font-bold text-[#0f1722] tabular-nums block mt-0.5">
                  {formatDuration(journey.totalMinutes)}
                </span>
              )}
            </div>
          </div>

          {/* Duration Breakdown Strip */}
          <div className="flex items-center justify-between text-[10.5px] text-slate-500 pt-2 border-t border-slate-100 tabular-nums">
            <span>
              Total waktu:{' '}
              <strong className="font-semibold text-[#0f1722]">
                {formatDuration(journey.totalMinutes)}
              </strong>
            </span>
            <span>
              {journey.transferBufferMinutes > 0
                ? `${formatDuration(journey.inVehicleMinutes)} jalan + ${formatDuration(journey.transferBufferMinutes)} tunggu`
                : `${journey.transferCount}× ganti moda`}
            </span>
          </div>

          {/* Cost Breakdown Bar */}
          {costEntries.length > 0 && journey.totalFareRupiah > 0 && (
            <div>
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
              <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 mt-1.5 text-[10px] font-medium text-slate-500">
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

          {/* Anti-False-Hope Advisory Banner */}
          {hasVolatileFare || hasPsoTrain ? (
            <div className="rounded-lg bg-[#fef8ec] border border-[#f2dfb5] px-2.5 py-2 flex items-start gap-2">
              <AlertTriangle className="w-3.5 h-3.5 text-[#a16207] shrink-0 mt-0.5" />
              <p className="text-[10.5px] text-[#7c4d03] leading-snug">
                <strong className="font-bold">Antisipasi biaya:</strong> Harga bisa lebih mahal karena{' '}
                {riskFactors.slice(0, 2).join(' & ')}.{' '}
                {hasVolatileFare && (
                  <>
                    Siapkan dana hingga{' '}
                    <strong className="tabular-nums">{formatRupiah(journey.totalMaxFareRupiah)}</strong>.
                  </>
                )}
              </p>
            </div>
          ) : (
            <div className="rounded-lg bg-[#eef8f2] border border-[#cdebd9] px-2.5 py-2 flex items-center gap-2">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#136841] shrink-0" />
              <p className="text-[10.5px] text-[#145335] leading-snug">
                <strong>Tarif tetap resmi</strong> — seluruh moda tidak terpengaruh surge jam sibuk.
              </p>
            </div>
          )}
        </div>

        {/* Comprehensive, Plain-Indonesian Step-by-Step Timeline */}
        <div className="space-y-0">
          {journey.legs.map((leg, idx) => {
            const style = MODE_STYLES[leg.mode];
            const fromPlace = placesById.get(leg.fromPlaceId);
            const toPlace = placesById.get(leg.toPlaceId);
            const isHighlighted = highlightedLeg === idx;
            const isLastLeg = idx === journey.legs.length - 1;
            const maxFare = leg.fareMaxRupiah ?? leg.fareRupiah;
            const isLegFixed = maxFare <= leg.fareRupiah;
            const bufferTip = getBufferInstruction(leg);

            return (
              <div
                key={`${leg.fromPlaceId}-${leg.toPlaceId}-${idx}`}
                onMouseEnter={() => onHoverLeg(idx)}
                onMouseLeave={() => onHoverLeg(-1)}
                onClick={() => onFocusLeg(idx)}
                className={`grid grid-cols-[20px_1fr] gap-2.5 px-2 py-1 -mx-2 rounded-xl cursor-pointer transition ${
                  isHighlighted ? 'bg-[#e9f3f4]/80' : 'hover:bg-slate-100/60'
                }`}
              >
                {/* Vertical Track + Step Number */}
                <div className="flex flex-col items-center">
                  {idx === 0 ? (
                    <span className="w-3 h-3 rounded-full border-[2.5px] border-[#0b4f56] bg-white mt-1 shrink-0" />
                  ) : (
                    <span
                      title={`Titik transit #${idx} di peta`}
                      className="w-[18px] h-[18px] rounded-full border-[1.5px] border-[#0f1722] bg-white text-[#0f1722] font-mono text-[9.5px] font-bold grid place-items-center mt-0.5 shrink-0"
                    >
                      {idx}
                    </span>
                  )}
                  <span
                    className="flex-1 min-h-[42px] my-1.5 rounded-full"
                    style={
                      style.dashArray
                        ? { borderLeft: `2px dashed ${style.color}`, width: 0 }
                        : { backgroundColor: style.color, width: 2.5 }
                    }
                  />
                </div>

                {/* Boarding Point + Clear Step Action Card */}
                <div className="pb-3 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="text-[9.5px] font-bold uppercase tracking-wider text-slate-400 block">
                        {idx === 0 ? 'Berangkat dari' : `Transit ${idx} · Pindah di`}
                      </span>
                      <div className="text-[12px] font-bold text-[#0f1722] leading-snug">
                        {fromPlace?.name || leg.fromPlaceId}
                      </div>
                      {fromPlace?.address && (
                        <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                          {fromPlace.address}
                        </div>
                      )}
                    </div>
                    <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0 mt-1">
                      {getStopBadge(fromPlace)}
                    </span>
                  </div>

                  {/* Step Action Card */}
                  <div
                    className="mt-2 rounded-xl border border-slate-200/85 bg-white p-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.025)] space-y-1.5"
                    style={{ borderLeftWidth: 3, borderLeftColor: style.color }}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2 min-w-0">
                        <span
                          className="w-6 h-6 rounded-lg grid place-items-center shrink-0 mt-0.5"
                          style={{ backgroundColor: style.bg, color: style.color }}
                        >
                          <ModeIcon mode={leg.mode} className="w-3.5 h-3.5" />
                        </span>
                        <div className="min-w-0">
                          <div className="text-[11.5px] font-bold text-[#0f1722] leading-snug">
                            <span className="text-slate-400 font-semibold">Langkah {idx + 1} · </span>
                            {getActionHeadline(leg)}
                          </div>
                          <div className="text-[10.5px] text-slate-600 mt-0.5 leading-snug">
                            {isLastLeg ? 'Langsung ke ' : 'Turun di '}
                            <strong className="font-semibold text-[#0f1722]">
                              {toPlace?.name || leg.toPlaceId}
                            </strong>
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-[11.5px] font-bold text-[#0f1722] tabular-nums">
                          {formatFareRange(leg.fareRupiah, maxFare)}
                        </div>
                        <div
                          className={`text-[9.5px] font-medium ${
                            isLegFixed ? 'text-[#136841]' : 'text-[#9a5508]'
                          }`}
                        >
                          {leg.fareRupiah === 0
                            ? 'Gratis'
                            : isLegFixed
                              ? 'Tarif tetap'
                              : 'Bisa naik saat ramai'}
                        </div>
                      </div>
                    </div>

                    {/* Plain-Language Operator + Duration + Buffer Row */}
                    <div className="pl-8 pt-1 border-t border-slate-100 text-[10px] text-slate-500 leading-relaxed space-y-0.5">
                      {leg.note && <div className="text-slate-600 font-medium">{leg.note}</div>}
                      <div className="flex flex-wrap items-center gap-x-1.5 text-slate-500 tabular-nums">
                        <span className="font-semibold text-slate-700">
                          ±{formatDuration(leg.minutes)}
                        </span>
                        {bufferTip && (
                          <>
                            <span className="text-slate-300">·</span>
                            <span>{bufferTip}</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}

          {/* Final Destination Stop */}
          <div className="grid grid-cols-[20px_1fr] gap-2.5 px-2 pt-0.5 -mx-2 items-start">
            <div className="flex justify-center pt-1.5">
              <span className="w-3 h-3 rounded-full bg-[#c8522b] ring-[3px] ring-[#c8522b]/15" />
            </div>
            <div className="flex items-start justify-between gap-2 min-w-0">
              <div className="min-w-0">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#c8522b] block">
                  Tiba di tujuan
                </span>
                <div className="text-[12px] font-bold text-[#0f1722] leading-snug">
                  {destPlace?.name || lastLeg.toPlaceId}
                </div>
                {destPlace?.address && (
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                    {destPlace.address}
                  </div>
                )}
              </div>
              <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-[#fdf0eb] text-[#c8522b] shrink-0 mt-1">
                {getStopBadge(destPlace)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
});
