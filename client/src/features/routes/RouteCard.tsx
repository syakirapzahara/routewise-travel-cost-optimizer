import { ChevronRight } from 'lucide-react';
import { ModeIcon } from '../../components/ModeIcon';
import { QualityBadge } from '../../components/QualityBadge';
import { MODE_STYLES } from '../../config/transitConfig';
import type { JourneyOption } from '../../types/transit';
import { formatDuration, formatRupiah } from '../../utils/format';

interface RouteCardProps {
  journey: JourneyOption;
  selected: boolean;
  onSelect: () => void;
}

function getDominantAccent(journey: JourneyOption): string {
  let maxMins = -1;
  let color = '#0d5259';
  for (const leg of journey.legs) {
    if (leg.minutes > maxMins) {
      maxMins = leg.minutes;
      color = MODE_STYLES[leg.mode].color;
    }
  }
  return color;
}

export function RouteCard({ journey, selected, onSelect }: RouteCardProps) {
  const accent = getDominantAccent(journey);
  const totalInVeh = Math.max(
    journey.legs.reduce((s, l) => s + l.minutes, 0),
    1
  );

  const strategyStyle =
    journey.strategyTag === 'cheapest'
      ? 'bg-[#e7f3f4] text-[#0d5259]'
      : journey.strategyTag === 'fastest'
        ? 'bg-[#efeffb] text-[#4e46a3]'
        : journey.strategyTag === 'balanced'
          ? 'bg-[#fdf0eb] text-[#c4512b]'
          : 'bg-slate-100 text-slate-600';

  const transferText =
    journey.transferCount === 0 ? 'Langsung' : `${journey.transferCount}× transit`;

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
      className={`relative overflow-hidden rounded-xl bg-white p-2.5 pl-3.5 cursor-pointer transition-all duration-150 ${
        selected
          ? 'border-[1.5px] border-[#0d5259] shadow-[0_6px_18px_-6px_rgba(13,82,89,0.16)]'
          : 'border border-slate-900/[0.08] shadow-[0_1px_2px_rgba(15,23,42,0.04)] hover:border-slate-900/20 hover:shadow-[0_4px_12px_-4px_rgba(15,23,42,0.08)]'
      }`}
    >
      <span
        className="absolute left-0 top-0 bottom-0 transition-all"
        style={{
          width: selected ? 3.5 : 2.5,
          backgroundColor: selected ? '#0d5259' : accent,
          opacity: selected ? 1 : 0.45,
        }}
      />

      {/* Row 1: Strategy + Trade-off Delta + Quality Badge */}
      <div className="flex items-center justify-between gap-1.5 mb-1.5">
        <div className="flex items-center gap-1 min-w-0">
          <span className={`px-1.5 py-0.5 rounded-full text-[9.5px] font-bold shrink-0 ${strategyStyle}`}>
            {journey.strategyLabel}
          </span>
          {journey.tradeoffNote && (
            <span className="text-[10px] font-medium text-slate-500 truncate">
              {journey.tradeoffNote}
            </span>
          )}
        </div>
        <QualityBadge quality={journey.overallQuality} compact />
      </div>

      {/* Row 2: Price + Duration + Transfers */}
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <span className="text-[15.5px] font-bold tracking-[-0.025em] text-[#111922] tabular-nums">
          {formatRupiah(journey.totalFareRupiah)}
        </span>
        <div className="flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
          <strong className="font-semibold text-[#111922]">{formatDuration(journey.totalMinutes)}</strong>
          <span>·</span>
          <span>{transferText}</span>
        </div>
      </div>

      {/* Row 3: Proportional Duration Bar */}
      <div className="flex h-[3.5px] rounded-full overflow-hidden gap-0.5 bg-slate-100 mb-2">
        {journey.legs.map((leg, i) => {
          const style = MODE_STYLES[leg.mode];
          const flexPct = Math.max(8, Math.round((leg.minutes / totalInVeh) * 100));
          return (
            <div
              key={i}
              style={{ flex: `${flexPct} 1 0`, backgroundColor: style.color }}
              className="h-full rounded-full"
              title={`${style.label} · ${formatDuration(leg.minutes)}`}
            />
          );
        })}
      </div>

      {/* Row 4: Clean Mode Chain */}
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
                <span>{style.label}</span>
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
