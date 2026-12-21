import { ChevronRight } from 'lucide-react';
import { ModeIcon } from '../../components/ModeIcon';
import { MODE_STYLES } from '../../config/transitConfig';
import type { JourneyLeg, JourneyOption } from '../../types/transit';
import { formatDuration, formatFareRange } from '../../utils/format';

interface RouteCardProps {
  journey: JourneyOption;
  selected: boolean;
  onSelect: () => void;
}

function getDominantAccent(journey: JourneyOption): string {
  let maxMins = -1;
  let color = '#0b4f56';
  for (const leg of journey.legs) {
    if (leg.minutes > maxMins) {
      maxMins = leg.minutes;
      color = MODE_STYLES[leg.mode].color;
    }
  }
  return color;
}

function getFriendlyChipLabel(leg: JourneyLeg): string {
  const note = (leg.note ?? '').toLowerCase();
  if (leg.mode === 'Bus' && (note.includes('angkot') || note.includes('damri') || note.includes('trans metro'))) {
    return note.includes('angkot') ? 'Angkot / DAMRI' : 'Bus Kota';
  }
  if (leg.mode === 'KRL' && note.includes('commuter line bandung')) {
    return 'Commuter Line';
  }
  return MODE_STYLES[leg.mode].label;
}

export function RouteCard({ journey, selected, onSelect }: RouteCardProps) {
  const accent = getDominantAccent(journey);
  const totalInVeh = Math.max(
    journey.legs.reduce((s, l) => s + l.minutes, 0),
    1
  );

  const strategyStyle =
    journey.strategyTag === 'cheapest'
      ? 'bg-[#e6f3f4] text-[#0b4f56]'
      : journey.strategyTag === 'fastest'
        ? 'bg-[#eef0fb] text-[#47409c]'
        : journey.strategyTag === 'balanced'
          ? 'bg-[#fdf0eb] text-[#bd4b26]'
          : journey.strategyLabel === 'Minim Transit'
            ? 'bg-[#e8f2fc] text-[#1f5795]'
            : 'bg-slate-100 text-slate-600';

  const transferText =
    journey.transferCount === 0 ? 'Langsung' : `${journey.transferCount}× ganti`;
  const isFixedPrice = journey.totalMaxFareRupiah <= journey.totalFareRupiah;

  return (
    <article
      role="button"
      tabIndex={0}
      aria-pressed={selected}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      className={`relative overflow-hidden rounded-xl bg-white p-3 pl-3.5 cursor-pointer transition-all duration-150 ${
        selected
          ? 'border border-[#0b4f56] ring-2 ring-[#0b4f56]/12 shadow-[0_6px_18px_-8px_rgba(11,79,86,0.22)]'
          : 'border border-slate-200/85 shadow-[0_1px_2px_rgba(15,23,42,0.025)] hover:border-slate-300 hover:shadow-[0_4px_12px_-6px_rgba(15,23,42,0.08)]'
      }`}
    >
      <span
        className="absolute left-0 top-0 bottom-0 transition-all"
        style={{
          width: selected ? 3.5 : 2.5,
          backgroundColor: selected ? '#0b4f56' : accent,
          opacity: selected ? 1 : 0.35,
        }}
      />

      {/* Row 1: Strategy + Tradeoff + Subtle Price Certainty Indicator (No noisy yellow badge spam!) */}
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${strategyStyle}`}>
            {journey.strategyLabel}
          </span>
          {journey.tradeoffNote && (
            <span className="text-[10.5px] font-medium text-slate-500 truncate">
              {journey.tradeoffNote}
            </span>
          )}
        </div>
        <span
          className={`text-[10px] font-semibold shrink-0 ${
            isFixedPrice ? 'text-[#136841]' : 'text-slate-400'
          }`}
        >
          {isFixedPrice ? 'Tarif tetap' : 'Kisaran harga'}
        </span>
      </div>

      {/* Row 2: Honest Price Range (Normal – Worst Case) + Duration & Transfers */}
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <span className="text-[15.5px] font-bold tracking-[-0.025em] text-[#0f1722] tabular-nums">
          {formatFareRange(journey.totalFareRupiah, journey.totalMaxFareRupiah)}
        </span>
        <div className="flex items-center gap-1 text-[11px] text-slate-500 tabular-nums shrink-0">
          <strong className="font-semibold text-[#1e293b]">{formatDuration(journey.totalMinutes)}</strong>
          <span className="text-slate-300">·</span>
          <span>{transferText}</span>
        </div>
      </div>

      {/* Row 3: Proportional Mode Duration Bar */}
      <div className="flex h-[3.5px] rounded-full overflow-hidden gap-0.5 bg-slate-100 mb-2">
        {journey.legs.map((leg, i) => {
          const style = MODE_STYLES[leg.mode];
          const flexPct = Math.max(8, Math.round((leg.minutes / totalInVeh) * 100));
          return (
            <div
              key={i}
              style={{ flex: `${flexPct} 1 0`, backgroundColor: style.color }}
              className="h-full rounded-full"
              title={`${getFriendlyChipLabel(leg)} · ${formatDuration(leg.minutes)}`}
            />
          );
        })}
      </div>

      {/* Row 4: Clean Mode Sequence */}
      <div className="flex flex-wrap items-center gap-1">
        {journey.legs.map((leg, i) => {
          const style = MODE_STYLES[leg.mode];
          return (
            <div key={i} className="inline-flex items-center gap-0.5">
              <span
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold"
                style={{ backgroundColor: style.bg, color: style.color }}
              >
                <ModeIcon mode={leg.mode} className="w-2.5 h-2.5" />
                <span>{getFriendlyChipLabel(leg)}</span>
              </span>
              {i < journey.legs.length - 1 && (
                <ChevronRight className="w-2.5 h-2.5 text-slate-300 shrink-0" />
              )}
            </div>
          );
        })}
      </div>
    </article>
  );
}
