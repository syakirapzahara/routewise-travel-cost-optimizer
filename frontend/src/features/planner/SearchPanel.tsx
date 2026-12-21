import { memo, useState } from 'react';
import { ArrowUpDown, SlidersHorizontal } from 'lucide-react';
import { FILTER_GROUPS } from '../../config/transitConfig';
import type { PlacePoint } from '../../types/transit';
import { LocationSearchInput } from './LocationSearchInput';

interface SearchPanelProps {
  origin: PlacePoint | null;
  destination: PlacePoint | null;
  hubs: PlacePoint[];
  pickTarget: 'from' | 'to' | null;
  enabledGroups: Set<string>;
  loading: boolean;
  onSelectOrigin: (pt: PlacePoint | null) => void;
  onSelectDestination: (pt: PlacePoint | null) => void;
  onSwap: () => void;
  onToggleMapPick: (target: 'from' | 'to') => void;
  onToggleFilterGroup: (groupId: string) => void;
}

export const SearchPanel = memo(function SearchPanel({
  origin,
  destination,
  hubs,
  pickTarget,
  enabledGroups,
  loading,
  onSelectOrigin,
  onSelectDestination,
  onSwap,
  onToggleMapPick,
  onToggleFilterGroup,
}: SearchPanelProps) {
  const [filtersOpen, setFiltersOpen] = useState(false);

  const activeCount = enabledGroups.size;
  const totalCount = FILTER_GROUPS.length;

  return (
    <div className="px-3 pt-3 pb-2.5 bg-white border-b border-slate-200/80 space-y-2.5">
      {/* Specific Origin & Destination Inputs with subtle vertical route rail */}
      <div className="grid grid-cols-[1fr_28px] gap-1.5 items-stretch">
        <div className="relative space-y-1.5 min-w-0">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute left-[13.5px] top-[22px] bottom-[22px] w-px border-l border-dashed border-slate-300 z-10"
          />
          <LocationSearchInput
            role="from"
            value={origin}
            hubs={hubs}
            placeholder="Dari mana? (alamat, kampus, stasiun…)"
            isPickingOnMap={pickTarget === 'from'}
            onSelect={onSelectOrigin}
            onToggleMapPick={() => onToggleMapPick('from')}
          />
          <LocationSearchInput
            role="to"
            value={destination}
            hubs={hubs}
            placeholder="Ke mana? (kota, tujuan spesifik…)"
            isPickingOnMap={pickTarget === 'to'}
            onSelect={onSelectDestination}
            onToggleMapPick={() => onToggleMapPick('to')}
          />
        </div>

        <button
          type="button"
          onClick={onSwap}
          title="Tukar asal dan tujuan"
          aria-label="Tukar asal dan tujuan"
          className="rounded-lg border border-slate-200/90 bg-[#f6f8fb] hover:bg-[#e7f3f4] hover:border-[#0d5259]/30 hover:text-[#0d5259] text-slate-500 grid place-items-center transition cursor-pointer"
        >
          <ArrowUpDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Slim Utility Footer: Hint + Collapsible Mode Filter Trigger */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-[10.5px] text-slate-400 truncate">
          Ketik lokasi spesifik atau pin di peta
        </span>

        <button
          type="button"
          onClick={() => setFiltersOpen((v) => !v)}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[10.5px] font-semibold shrink-0 transition cursor-pointer ${
            filtersOpen || activeCount < totalCount
              ? 'bg-[#e7f3f4] border-[#0d5259]/30 text-[#0d5259]'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          <SlidersHorizontal className="w-3 h-3" />
          <span>Filter Moda</span>
          {activeCount < totalCount && (
            <span className="font-mono text-[9.5px]">
              {activeCount}/{totalCount}
            </span>
          )}
        </button>
      </div>

      {/* Collapsible Mode Filter Chips */}
      {filtersOpen && (
        <div className="pt-1.5 border-t border-slate-100 flex flex-wrap gap-1">
          {FILTER_GROUPS.map((g) => {
            const selected = enabledGroups.has(g.id);
            return (
              <button
                key={g.id}
                type="button"
                aria-pressed={selected}
                onClick={() => onToggleFilterGroup(g.id)}
                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10.5px] font-semibold transition cursor-pointer ${
                  selected
                    ? 'bg-slate-50 border-slate-300 text-slate-800'
                    : 'bg-transparent border-dashed border-slate-300 text-slate-400 line-through opacity-60 hover:opacity-100'
                }`}
              >
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: g.color }} />
                <span>{g.label}</span>
              </button>
            );
          })}
        </div>
      )}

      {loading && (
        <div className="h-0.5 w-full rounded-full bg-slate-100 overflow-hidden">
          <div className="h-full w-1/2 bg-[#0d5259] rounded-full animate-pulse" />
        </div>
      )}
    </div>
  );
});
