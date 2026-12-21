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
import { RouteWiseApi, type ConnectionMode } from './services/routeWiseApi';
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

  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('checking');
  const [apiError, setApiError] = useState<string | null>(null);
  const [hubs, setHubs] = useState<PlacePoint[]>([]);

  // Starts clean like a real production travel app (user searches or picks popular/recent)
  const [origin, setOrigin] = useState<PlacePoint | null>(null);
  const [destination, setDestination] = useState<PlacePoint | null>(null);
  const [recentSearches, setRecentSearches] = useState<RecentSearchItem[]>(loadRecentSearches);

  const [enabledGroups, setEnabledGroups] = useState<Set<string>>(
    () => new Set(FILTER_GROUPS.map((g) => g.id))
  );
  const [sortBy, setSortBy] = useState<SortCriterion>('fare');
  const [rawJourneys, setRawJourneys] = useState<JourneyOption[]>([]);
  const [loading, setLoading] = useState(false);

  const [inspectorOpen, setInspectorOpen] = useState(true);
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

  const loadHubs = useCallback(async () => {
    setConnectionMode('checking');
    const res = await apiRef.current.loadHubs();
    setHubs(res.hubs);
    setConnectionMode(res.mode);
    setApiError(res.error ?? null);
  }, []);

  useEffect(() => {
    loadHubs();
  }, [loadHubs]);

  // Save completed searches to localStorage recent history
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

  useEffect(() => {
    if (!origin || !destination || hubs.length === 0) {
      setRawJourneys([]);
      setLoading(false);
      return;
    }

    const seq = ++searchSeqRef.current;
    setLoading(true);

    (async () => {
      const res = await apiRef.current.planJourneys(
        origin,
        destination,
        allowedModes,
        hubs,
        placesById
      );
      if (seq !== searchSeqRef.current) return;
      setRawJourneys(res.journeys);
      setConnectionMode(res.mode);
      setApiError(apiRef.current.lastError);
      setSelectedIndex(0);
      setHighlightedLeg(-1);
      setLoading(false);
      if (res.journeys.length > 0) {
        recordRecentSearch(origin, destination);
      }
    })();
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

  const hasActiveSearch = Boolean(origin && destination);
  const showInspector = hasActiveSearch && inspectorOpen;
  const safeSelectedIdx = Math.min(selectedIndex, Math.max(0, sortedJourneys.length - 1));
  const activeJourney = sortedJourneys[safeSelectedIdx] ?? null;

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-[#eef1f5]">
      <TopBar
        connectionMode={connectionMode}
        apiBaseUrl={apiRef.current.baseUrl}
        apiError={apiError}
        onReconnect={(url) => {
          apiRef.current.forcePreview = false;
          apiRef.current.setBaseUrl(url);
          loadHubs();
        }}
        onUsePreview={() => {
          apiRef.current.forcePreview = true;
          loadHubs();
        }}
        onOpenPolicy={() => setPolicyOpen(true)}
        onResetHome={() => {
          setOrigin(null);
          setDestination(null);
          setRawJourneys([]);
          setHighlightedLeg(-1);
        }}
      />

      {/* Fluid 80%-zoom calibrated proportions: Column 1 | Column 2 | spacious Map (never clips!) */}
      <main
        className={`flex-1 grid min-h-0 overflow-hidden ${
          showInspector
            ? 'grid-cols-1 lg:grid-cols-[clamp(268px,23vw,304px)_clamp(284px,24.5vw,324px)_1fr]'
            : 'grid-cols-1 lg:grid-cols-[clamp(290px,25vw,324px)_1fr]'
        }`}
      >
        {/* Column 1: Planner + Discovery / Pareto Route List */}
        <aside className="flex flex-col bg-[#f5f7fa] border-r border-slate-200/80 min-h-0 min-w-0 overflow-hidden z-20">
          <SearchPanel
            origin={origin}
            destination={destination}
            hubs={hubs}
            pickTarget={pickTarget}
            enabledGroups={enabledGroups}
            loading={loading}
            onSelectOrigin={(pt) => setOrigin(pt)}
            onSelectDestination={(pt) => setDestination(pt)}
            onSwap={handleSwap}
            onToggleMapPick={(t) => setPickTarget((prev) => (prev === t ? null : t))}
            onToggleFilterGroup={handleToggleFilterGroup}
          />

          <div className="flex-1 overflow-y-auto min-h-0">
            <RouteListView
              origin={origin}
              destination={destination}
              journeys={sortedJourneys}
              selectedIndex={safeSelectedIdx}
              sortBy={sortBy}
              loading={loading}
              recentSearches={recentSearches}
              onChangeSort={(s) => {
                setSortBy(s);
                setSelectedIndex(0);
              }}
              onSelectRoute={(idx) => {
                setSelectedIndex(idx);
                setHighlightedLeg(-1);
                if (!inspectorOpen) setInspectorOpen(true);
              }}
              onRunCorridor={(fromPt, toPt) => {
                setOrigin(fromPt);
                setDestination(toPt);
                setInspectorOpen(true);
              }}
              onClearRecent={() => {
                setRecentSearches([]);
                localStorage.removeItem(RECENT_STORAGE_KEY);
              }}
            />
          </div>
        </aside>

        {/* Column 2: Simultaneous Door-to-Door Inspector (appears cleanly when a route is active) */}
        {showInspector && (
          <section
            aria-label="Rincian Rute Terpilih"
            className="hidden lg:block min-h-0 overflow-hidden border-r border-slate-900/[0.08] z-10 shadow-[6px_0_20px_-10px_rgba(15,23,42,0.09)]"
          >
            <ItineraryDetailView
              journey={activeJourney}
              placesById={placesById}
              highlightedLeg={highlightedLeg}
              loading={loading}
              onCollapse={() => setInspectorOpen(false)}
              onHoverLeg={setHighlightedLeg}
              onFocusLeg={(legIdx) =>
                setFocusedLegTrigger((prev) => ({ legIdx, nonce: (prev?.nonce ?? 0) + 1 }))
              }
            />
          </section>
        )}

        {/* Right: Spacious Cartographic Map */}
        <div className="hidden lg:block relative min-h-0 h-full">
          {hasActiveSearch && !inspectorOpen && (
            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="absolute top-[92px] left-3 z-[550] inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-white border border-slate-900/10 text-[11px] font-semibold text-[#0d5259] shadow-md cursor-pointer transition"
            >
              <PanelLeftOpen className="w-3.5 h-3.5" />
              <span>Buka Rincian</span>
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
            onSelectRoute={(idx) => setSelectedIndex(idx)}
            onHoverLeg={setHighlightedLeg}
            onMapPick={handleMapPick}
            onCancelPick={() => setPickTarget(null)}
          />
        </div>
      </main>

      <DataPolicyModal open={policyOpen} onClose={() => setPolicyOpen(false)} />
    </div>
  );
}
