import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PanelLeftOpen } from 'lucide-react';
import { FILTER_GROUPS } from './config/transitConfig';
import { DataPolicyModal } from './features/layout/DataPolicyModal';
import { TopBar } from './features/layout/TopBar';
import { TransitMap } from './features/map/TransitMap';
import { SearchPanel } from './features/planner/SearchPanel';
import { ItineraryDetailView } from './features/routes/ItineraryDetailView';
import { RouteListView, type RecentSearchItem } from './features/routes/RouteListView';
import { reverseGeocode } from './services/geocodingService';
import { RouteWiseApi } from './services/routeWiseApi';
import type { JourneyOption, PlacePoint, SortCriterion, TransportMode } from './types/transit';

const RECENT_STORAGE_KEY = 'routewise.recentSearches.v1';

function loadRecentSearches(): RecentSearchItem[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 5) : [];
  } catch {
    return [];
  }
}

export function App() {
  const apiRef = useRef(new RouteWiseApi());
  const searchSeqRef = useRef(0);

  const [hubs, setHubs] = useState<PlacePoint[]>([]);
  const [origin, setOrigin] = useState<PlacePoint | null>(null);
  const [destination, setDestination] = useState<PlacePoint | null>(null);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(loadRecentSearches);

  const [enabledGroups, setEnabledGroups] = useState<Set<string>>(
    () => new Set(FILTER_GROUPS.map((g) => g.id))
  );
  const [sortBy, setSortBy] = useState<SortCriterion>('fare');
  const [rawJourneys, setRawJourneys] = useState<JourneyOption[]>([]);
  const [searchNotice, setSearchNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [inspectorOpen, setInspectorOpen] = useState(true);
  const [mobileTab, setMobileTab] = useState<'routes' | 'guide' | 'map'>('routes');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [highlightedLeg, setHighlightedLeg] = useState(-1);
  const [focusedLegTrigger, setFocusedLegTrigger] = useState<{ legIdx: number; nonce: number } | null>(null);
  const [pickTarget, setPickTarget] = useState<'from' | 'to' | null>(null);
  const [policyOpen, setPolicyOpen] = useState(false);

  const placesById = useMemo(() => {
    const map = new Map<string, PlacePoint>();
    for (const h of hubs) map.set(h.id, h);
    if (origin) map.set(origin.id, origin);
    if (destination) map.set(destination.id, destination);
    return map;
  }, [hubs, origin, destination]);

  const allowedModes = useMemo(() => {
    const set = new Set<TransportMode>();
    for (const grp of FILTER_GROUPS) {
      if (enabledGroups.has(grp.id)) grp.modes.forEach((m) => set.add(m));
    }
    return set;
  }, [enabledGroups]);

  const sortedJourneys = useMemo(() => {
    return [...rawJourneys].sort((a, b) => {
      if (sortBy === 'time') return a.totalMinutes - b.totalMinutes || a.totalFareRupiah - b.totalFareRupiah;
      if (sortBy === 'transfers') return a.transferCount - b.transferCount || a.totalFareRupiah - b.totalFareRupiah;
      return a.totalFareRupiah - b.totalFareRupiah || a.totalMinutes - b.totalMinutes;
    });
  }, [rawJourneys, sortBy]);

  useEffect(() => {
    apiRef.current.loadHubs().then((res) => setHubs(res.hubs));
  }, []);

  const recordRecentSearch = useCallback((fromPt: PlacePoint, toPt: PlacePoint) => {
    setRecentSearches((prev) => {
      const key = `${fromPt.name}|${toPt.name}`;
      const filtered = prev.filter((r) => `${r.origin.name}|${r.destination.name}` !== key);
      const next: RecentSearchItem[] = [
        { id: `${Date.now()}`, origin: fromPt, destination: toPt, timestamp: Date.now() },
        ...filtered,
      ].slice(0, 5);
      try {
        localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota issues
      }
      return next;
    });
  }, []);

  // Two-phase instant planning with AbortController for clean background OSRM street refinement
  useEffect(() => {
    if (!origin || !destination || hubs.length === 0) {
      setRawJourneys([]);
      setSearchNotice(null);
      setLoading(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    const abortCtrl = new AbortController();
    setLoading(true);
    setSearchNotice(null);

    (async () => {
      const res = await apiRef.current.planJourneys(
        origin,
        destination,
        allowedModes,
        hubs,
        placesById,
        (refined) => {
          if (seq !== searchSeqRef.current || abortCtrl.signal.aborted) return;
          setRawJourneys(refined);
          if (refined.length === 0) {
            setSearchNotice(
              'Rute darat melintasi perairan tidak tersedia. Gunakan titik pelabuhan/bandara terdekat atau pilih lokasi di cakupan aktif RouteWise.'
            );
          }
        },
        abortCtrl.signal
      );
      if (seq !== searchSeqRef.current || abortCtrl.signal.aborted) return;
      setRawJourneys(res.journeys);
      setSearchNotice(res.notice);
      setSelectedIndex(0);
      setHighlightedLeg(-1);
      setLoading(false);
      if (res.journeys.length > 0) {
        recordRecentSearch(origin, destination);
      }
    })();

    return () => {
      abortCtrl.abort();
    };
  }, [origin, destination, allowedModes, hubs, placesById, recordRecentSearch]);

  const handleSwap = useCallback(() => {
    if (!origin && !destination) return;
    const nextOrigin = destination
      ? destination.isCustom
        ? { ...destination, id: 'CUSTOM_FROM' }
        : destination
      : null;
    const nextDest = origin
      ? origin.isCustom
        ? { ...origin, id: 'CUSTOM_TO' }
        : origin
      : null;
    setOrigin(nextOrigin);
    setDestination(nextDest);
  }, [origin, destination]);

  const handleMapPick = useCallback(async (target: 'from' | 'to', lat: number, lng: number) => {
    setPickTarget(null);
    setMobileTab('routes');
    const id = target === 'from' ? 'CUSTOM_FROM' : 'CUSTOM_TO';
    const placeholder: PlacePoint = {
      id,
      code: 'PIN',
      hubType: 'ExactLocation',
      name: `Memuat alamat (${lat.toFixed(3)}, ${lng.toFixed(3)})…`,
      city: 'Indonesia',
      latitude: lat,
      longitude: lng,
      isCustom: true,
    };
    if (target === 'from') setOrigin(placeholder);
    else setDestination(placeholder);

    const resolved = await reverseGeocode(lat, lng);
    const finalPt = { ...resolved, id, isCustom: true };
    if (target === 'from') setOrigin(finalPt);
    else setDestination(finalPt);
  }, []);

  const handleQuickPickPlace = useCallback((role: 'from' | 'to', place: PlacePoint) => {
    if (role === 'from') setOrigin(place);
    else setDestination(place);
    setInspectorOpen(true);
  }, []);

  const handleToggleFilterGroup = useCallback((groupId: string) => {
    setEnabledGroups((prev) => {
      const next = new Set(prev);
      if (next.has(groupId)) {
        if (next.size === 1) return prev;
        next.delete(groupId);
      } else {
        next.add(groupId);
      }
      return next;
    });
  }, []);

  const handleOpenPolicy = useCallback(() => setPolicyOpen(true), []);
  const handleClosePolicy = useCallback(() => setPolicyOpen(false), []);
  const handleResetHome = useCallback(() => {
    setOrigin(null);
    setDestination(null);
    setRawJourneys([]);
    setHighlightedLeg(-1);
  }, []);
  const handleToggleMapPick = useCallback((t: 'from' | 'to') => {
    setPickTarget((prev) => {
      const next = prev === t ? null : t;
      if (next) setMobileTab('map');
      return next;
    });
  }, []);
  const handleCancelPick = useCallback(() => setPickTarget(null), []);
  const handleChangeSort = useCallback((s: SortCriterion) => {
    setSortBy(s);
    setSelectedIndex(0);
  }, []);
  const handleSelectRoute = useCallback((idx: number) => {
    setSelectedIndex(idx);
    setHighlightedLeg(-1);
    setInspectorOpen(true);
    setMobileTab('guide');
  }, []);
  const handleSelectMapRoute = useCallback((idx: number) => {
    setSelectedIndex(idx);
  }, []);
  const handleRunCorridor = useCallback((fromPt: PlacePoint, toPt: PlacePoint) => {
    setOrigin(fromPt);
    setDestination(toPt);
    setInspectorOpen(true);
  }, []);
  const handleClearRecent = useCallback(() => {
    setRecentSearches([]);
    localStorage.removeItem(RECENT_STORAGE_KEY);
  }, []);
  const handleCollapseInspector = useCallback(() => setInspectorOpen(false), []);
  const handleFocusLeg = useCallback((legIdx: number) => {
    setFocusedLegTrigger((prev) => ({ legIdx, nonce: (prev?.nonce ?? 0) + 1 }));
  }, []);

  const hasActiveSearch = Boolean(origin && destination);
  const showInspector = hasActiveSearch && inspectorOpen;
  const safeSelectedIdx = Math.min(selectedIndex, Math.max(0, sortedJourneys.length - 1));
  const activeJourney = sortedJourneys[safeSelectedIdx] ?? null;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#f4f6f9]">
      <TopBar onOpenPolicy={handleOpenPolicy} onResetHome={handleResetHome} />

      {/* Mobile / Narrow-Screen View Switcher (hidden on desktop lg: where all 3 panes appear side-by-side) */}
      <div className="lg:hidden bg-white border-b border-slate-200/80 px-3 py-1.5 flex items-center gap-1 shrink-0">
        {(
          [
            { id: 'routes', label: 'Rute' },
            { id: 'guide', label: 'Panduan' },
            { id: 'map', label: 'Peta' },
          ] as const
        ).map((tab) => {
          const disabled = tab.id === 'guide' && !hasActiveSearch;
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              disabled={disabled}
              onClick={() => setMobileTab(tab.id)}
              className={`flex-1 py-1 rounded-md text-[11.5px] font-semibold transition cursor-pointer ${
                active
                  ? 'bg-[#0b4f56] text-white'
                  : disabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      <main
        className={`flex-1 grid min-h-0 overflow-hidden ${
          showInspector
            ? 'grid-cols-1 lg:grid-cols-[clamp(268px,23vw,302px)_clamp(296px,26vw,342px)_1fr]'
            : 'grid-cols-1 lg:grid-cols-[clamp(292px,25vw,324px)_1fr]'
        }`}
      >
        {/* Column 1: Planner + Discovery / Pareto Route List */}
        <aside
          className={`${
            mobileTab === 'routes' ? 'flex' : 'hidden lg:flex'
          } flex-col bg-[#f6f8fa] border-r border-slate-200/80 min-h-0 min-w-0 overflow-hidden z-20`}
        >
          <SearchPanel
            origin={origin}
            destination={destination}
            hubs={hubs}
            pickTarget={pickTarget}
            enabledGroups={enabledGroups}
            loading={loading}
            onSelectOrigin={setOrigin}
            onSelectDestination={setDestination}
            onSwap={handleSwap}
            onToggleMapPick={handleToggleMapPick}
            onToggleFilterGroup={handleToggleFilterGroup}
          />

          <div className="flex-1 overflow-y-auto min-h-0">
            <RouteListView
              origin={origin}
              destination={destination}
              journeys={sortedJourneys}
              placesById={placesById}
              selectedIndex={safeSelectedIdx}
              sortBy={sortBy}
              loading={loading}
              notice={searchNotice}
              recentSearches={recentSearches}
              onChangeSort={handleChangeSort}
              onSelectRoute={handleSelectRoute}
              onRunCorridor={handleRunCorridor}
              onClearRecent={handleClearRecent}
            />
          </div>
        </aside>

        {/* Column 2: Simultaneous Door-to-Door Step-by-Step Guide */}
        {showInspector && (
          <section
            aria-label="Panduan Rute Terpilih"
            className={`${
              mobileTab === 'guide' ? 'block' : 'hidden lg:block'
            } min-h-0 min-w-0 overflow-hidden border-r border-slate-200/80 z-10 shadow-[6px_0_20px_-10px_rgba(15,23,42,0.08)]`}
          >
            <ItineraryDetailView
              journey={activeJourney}
              placesById={placesById}
              highlightedLeg={highlightedLeg}
              loading={loading}
              onCollapse={handleCollapseInspector}
              onHoverLeg={setHighlightedLeg}
              onFocusLeg={handleFocusLeg}
            />
          </section>
        )}

        {/* Right: Spacious Cartographic Map (isolated stacking context so Leaflet z-index never bleeds over modals/dropdowns) */}
        <div
          className={`${
            mobileTab === 'map' ? 'block' : 'hidden lg:block'
          } relative isolate z-0 min-h-0 h-full`}
        >
          {hasActiveSearch && !inspectorOpen && (
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="absolute top-[92px] left-3 z-[550] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-white border border-slate-200 text-[11px] font-semibold text-[#0b4f56] shadow-md cursor-pointer transition"
            >
              <PanelLeftOpen className="w-3.5 h-3.5" />
              <span>Buka Panduan</span>
            </button>
          )}
          <TransitMap
            hubs={hubs}
            origin={origin}
            destination={destination}
            journeys={sortedJourneys}
            selectedIndex={safeSelectedIdx}
            highlightedLeg={highlightedLeg}
            focusedLegTrigger={focusedLegTrigger}
            pickTarget={pickTarget}
            onSelectRoute={handleSelectMapRoute}
            onHoverLeg={setHighlightedLeg}
            onMapPick={handleMapPick}
            onQuickPickPlace={handleQuickPickPlace}
            onCancelPick={handleCancelPick}
          />
        </div>
      </main>

      <DataPolicyModal open={policyOpen} onClose={handleClosePolicy} />
    </div>
  );
}
