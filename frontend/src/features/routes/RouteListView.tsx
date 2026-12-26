import { memo } from 'react';
import { ArrowRight, Clock, Compass, Route, Trash2 } from 'lucide-react';
import { POPULAR_ROUTES, type PopularCorridor } from '../../config/transitConfig';
import type { JourneyOption, PlacePoint, SortCriterion } from '../../types/transit';
import { RouteCard } from './RouteCard';

export interface RecentSearchItem {
  id: string;
  origin: PlacePoint;
  destination: PlacePoint;
  timestamp: number;
}

interface RouteListViewProps {
  origin: PlacePoint | null;
  destination: PlacePoint | null;
  journeys: JourneyOption[];
  placesById: Map<string, PlacePoint>;
  selectedIndex: number;
  sortBy: SortCriterion;
  loading: boolean;
  notice: string | null;
  recentSearches: RecentSearchItem[];
  onChangeSort: (sort: SortCriterion) => void;
  onSelectRoute: (idx: number) => void;
  onRunCorridor: (origin: PlacePoint, destination: PlacePoint) => void;
  onClearRecent: () => void;
}

const SORT_TABS: { id: SortCriterion; label: string }[] = [
  { id: 'fare', label: 'Termurah' },
  { id: 'time', label: 'Tercepat' },
  { id: 'transfers', label: 'Minim Transit' },
];

export const RouteListView = memo(function RouteListView({
  origin,
  destination,
  journeys,
  placesById,
  selectedIndex,
  sortBy,
  loading,
  notice,
  recentSearches,
  onChangeSort,
  onSelectRoute,
  onRunCorridor,
  onClearRecent,
}: RouteListViewProps) {
  // Real-app Welcome / Discovery State when user hasn't picked both Origin & Destination yet
  if (!origin || !destination) {
    return (
      <div className="p-3.5 space-y-4">
        {recentSearches.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-2 px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Pencarian Terakhir
              </span>
              <button
                type="button"
                onClick={onClearRecent}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <Trash2 className="w-3 h-3" />
                <span>Hapus</span>
              </button>
            </div>
            <div className="space-y-1.5">
              {recentSearches.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onRunCorridor(item.origin, item.destination)}
                  className="w-full text-left rounded-xl bg-white border border-slate-900/[0.07] hover:border-[#0d5259]/35 px-3 py-2.5 flex items-center justify-between gap-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition cursor-pointer group"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <div className="min-w-0">
                      <div className="text-[12px] font-semibold text-[#111922] truncate">
                        {item.origin.name.split(',')[0]} → {item.destination.name.split(',')[0]}
                      </div>
                      <div className="text-[10.5px] text-slate-400 truncate">
                        {item.origin.city} · {item.destination.city}
                      </div>
                    </div>
                  </div>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#0d5259] shrink-0 transition" />
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="flex items-center gap-1.5 mb-2 px-0.5">
            <Compass className="w-3.5 h-3.5 text-[#0d5259]" />
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Rute Populer di Indonesia
            </span>
          </div>
          <div className="space-y-1.5">
            {POPULAR_ROUTES.map((r: PopularCorridor) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onRunCorridor({ ...r.origin }, { ...r.destination })}
                className="w-full text-left rounded-xl bg-white border border-slate-900/[0.07] hover:border-[#0d5259]/35 px-3 py-2.5 flex items-center justify-between gap-2 shadow-[0_1px_2px_rgba(15,23,42,0.03)] transition cursor-pointer group"
              >
                <div className="min-w-0">
                  <div className="text-[12.5px] font-bold text-[#111922] truncate">{r.title}</div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">{r.subtitle}</div>
                </div>
                <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-[#0d5259] shrink-0 transition" />
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const fromShort = origin.name.split(',')[0];
  const toShort = destination.name.split(',')[0];

  return (
    <div className="p-3.5 space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h1 className="text-[13px] font-bold text-[#111922] tracking-[-0.01em] truncate">
          {fromShort} → {toShort}
        </h1>
        <span className="text-[11px] font-semibold text-slate-500 shrink-0 tabular-nums">
          {journeys.length} opsi
        </span>
      </div>

      {/* Segmented Sort Control */}
      <div
        role="tablist"
        aria-label="Urutkan rute"
        className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-slate-200/75 border border-slate-900/[0.06]"
      >
        {SORT_TABS.map((tab) => {
          const active = sortBy === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onChangeSort(tab.id)}
              className={`py-1 rounded-md text-[11.5px] font-semibold transition cursor-pointer ${
                active
                  ? 'bg-white text-[#111922] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading && journeys.length === 0 ? (
        <div className="space-y-2" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="rounded-xl bg-white border border-slate-900/[0.06] p-3.5 space-y-2 animate-pulse"
            >
              <div className="flex justify-between">
                <div className="h-3.5 w-20 rounded-full bg-slate-200/80" />
                <div className="h-3.5 w-14 rounded-full bg-slate-100" />
              </div>
              <div className="flex justify-between items-baseline">
                <div className="h-5 w-24 rounded bg-slate-200/90" />
                <div className="h-3.5 w-20 rounded bg-slate-100" />
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-100" />
            </div>
          ))}
        </div>
      ) : journeys.length === 0 ? (
        <div className="rounded-xl bg-white border border-dashed border-slate-300 p-5 text-center space-y-1.5">
          <Route className="w-5 h-5 text-slate-400 mx-auto" />
          <p className="text-[12.5px] font-bold text-[#0f1722]">Rute belum tersedia</p>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            {notice || 'Coba aktifkan filter moda lain atau pilih lokasi lain dalam jaringan cakupan RouteWise.'}
          </p>
        </div>
      ) : (
        <div className="space-y-2">
          {journeys.map((journey, idx) => (
            <RouteCard
              key={journey.signature}
              journey={journey}
              placesById={placesById}
              selected={idx === selectedIndex}
              onSelect={() => onSelectRoute(idx)}
            />
          ))}
        </div>
      )}
    </div>
  );
});
