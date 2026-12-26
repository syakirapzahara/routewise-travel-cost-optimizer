import { memo, useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Layers, Maximize2 } from 'lucide-react';
import { HUB_TYPE_LABELS, MODE_STYLES } from '../../config/transitConfig';
import { getCorridorGeometry } from '../../data/corridorGeometries';
import { haversineKm } from '../../engine/fareModels';
import type { JourneyLeg, JourneyOption, PlacePoint, TransportMode } from '../../types/transit';
import { formatDuration, formatFareRange } from '../../utils/format';

interface TransitMapProps {
  hubs: PlacePoint[];
  origin: PlacePoint | null;
  destination: PlacePoint | null;
  journeys: JourneyOption[];
  selectedIndex: number;
  highlightedLeg: number;
  focusedLegTrigger: { legIdx: number; nonce: number } | null;
  pickTarget: 'from' | 'to' | null;
  onSelectRoute: (idx: number) => void;
  onHoverLeg: (legIdx: number) => void;
  onMapPick: (target: 'from' | 'to', lat: number, lng: number) => void;
  onQuickPickPlace: (role: 'from' | 'to', place: PlacePoint) => void;
  onCancelPick: () => void;
}

const LEGEND_MODES: TransportMode[] = ['Shuttle', 'Train', 'Whoosh', 'MRT', 'KRL', 'Bus', 'Ferry', 'Flight', 'Ojek'];

function buildCurvedArc(from: [number, number], to: [number, number], steps = 28): [number, number][] {
  const [lat1, lng1] = from;
  const [lat2, lng2] = to;
  const midLat = (lat1 + lat2) / 2;
  const midLng = (lng1 + lng2) / 2;
  const dist = Math.hypot(lat2 - lat1, lng2 - lng1);
  const lift = Math.min(Math.max(dist * 0.18, 0.35), 1.6);

  const ctrlLat = midLat + lift;
  const ctrlLng = midLng;

  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const inv = 1 - t;
    pts.push([
      inv * inv * lat1 + 2 * inv * t * ctrlLat + t * t * lat2,
      inv * inv * lng1 + 2 * inv * t * ctrlLng + t * t * lng2,
    ]);
  }
  return pts;
}

function escapeHtml(s: string): string {
  return s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function shortPill(name: string): string {
  const base = name.split('(')[0].split(',')[0].trim();
  return base.length > 20 ? `${base.slice(0, 18)}…` : base;
}

export const TransitMap = memo(function TransitMap({
  hubs,
  origin,
  destination,
  journeys,
  selectedIndex,
  highlightedLeg,
  focusedLegTrigger,
  pickTarget,
  onSelectRoute,
  onHoverLeg,
  onMapPick,
  onQuickPickPlace,
  onCancelPick,
}: TransitMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const canvasRendererRef = useRef<L.Canvas | null>(null);
  const altLayerRef = useRef<L.LayerGroup | null>(null);
  const activeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const legPolylinesRef = useRef<
    { legIdx: number; casing: L.Polyline; stroke: L.Polyline; weight: number; coords: [number, number][] }[]
  >([]);
  const boundsRef = useRef<L.LatLngBounds | null>(null);
  const lastCorridorKeyRef = useRef<string>('');
  const pickTargetRef = useRef(pickTarget);
  const onSelectRouteRef = useRef(onSelectRoute);
  const onHoverLegRef = useRef(onHoverLeg);
  const onMapPickRef = useRef(onMapPick);
  const onQuickPickRef = useRef(onQuickPickPlace);

  const [showAllHubs, setShowAllHubs] = useState(false);
  const [showTransitLabels, setShowTransitLabels] = useState(false);

  pickTargetRef.current = pickTarget;
  onSelectRouteRef.current = onSelectRoute;
  onHoverLegRef.current = onHoverLeg;
  onMapPickRef.current = onMapPick;
  onQuickPickRef.current = onQuickPickPlace;

  // Initialize Leaflet map once with dedicated Canvas renderer + rAF-debounced resize
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const canvasRenderer = L.canvas({ padding: 0.5 });
    canvasRendererRef.current = canvasRenderer;

    const map = L.map(containerRef.current, {
      center: [-7.25, 110.2],
      zoom: 7,
      zoomControl: false,
      preferCanvas: true,
      renderer: canvasRenderer,
      fadeAnimation: false,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
      keepBuffer: 3,
      updateWhenIdle: false,
    }).addTo(map);

    L.control.zoom({ position: 'bottomright' }).addTo(map);

    altLayerRef.current = L.layerGroup().addTo(map);
    activeLayerRef.current = L.layerGroup().addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);

    // Only trigger React state update when crossing the zoom >= 14 label threshold!
    map.on('zoomend', () => {
      const shouldShow = map.getZoom() >= 14;
      setShowTransitLabels((prev) => (prev === shouldShow ? prev : shouldShow));
    });
    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickTargetRef.current) {
        onMapPickRef.current(pickTargetRef.current, e.latlng.lat, e.latlng.lng);
      }
    });

    mapRef.current = map;

    let rafId = 0;
    const ro = new ResizeObserver(() => {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    });
    ro.observe(containerRef.current);

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      canvasRendererRef.current = null;
    };
  }, []);

  // Re-render route geometry & markers
  useEffect(() => {
    const map = mapRef.current;
    const altLayer = altLayerRef.current;
    const activeLayer = activeLayerRef.current;
    const markerLayer = markerLayerRef.current;
    if (!map || !altLayer || !activeLayer || !markerLayer) return;

    altLayer.clearLayers();
    activeLayer.clearLayers();
    markerLayer.clearLayers();
    legPolylinesRef.current = [];

    const placesMap = new Map<string, PlacePoint>();
    hubs.forEach((h) => placesMap.set(h.id, h));
    if (origin) placesMap.set(origin.id, origin);
    if (destination) placesMap.set(destination.id, destination);

    const getCoords = (leg: JourneyLeg): [number, number][] | null => {
      if (leg.geometry && leg.geometry.length >= 2) return leg.geometry;
      const a = placesMap.get(leg.fromPlaceId);
      const b = placesMap.get(leg.toPlaceId);
      if (!a || !b) return null;
      if (leg.viaPlaceIds && leg.viaPlaceIds.length > 0) {
        const stops: PlacePoint[] = [a];
        for (const vid of leg.viaPlaceIds) {
          const vp = placesMap.get(vid);
          if (vp) stops.push(vp);
        }
        stops.push(b);
        const pts: [number, number][] = [];
        for (let i = 0; i < stops.length - 1; i++) {
          const seg = getCorridorGeometry(stops[i], stops[i + 1], leg.mode) ?? [
            [stops[i].latitude, stops[i].longitude],
            [stops[i + 1].latitude, stops[i + 1].longitude],
          ];
          if (pts.length > 0) pts.push(...seg.slice(1));
          else pts.push(...seg);
        }
        return pts;
      }
      const corridor = getCorridorGeometry(a, b, leg.mode);
      if (corridor) return corridor;
      const p1: [number, number] = [a.latitude, a.longitude];
      const p2: [number, number] = [b.latitude, b.longitude];
      return MODE_STYLES[leg.mode].curved ? buildCurvedArc(p1, p2) : [p1, p2];
    };

    journeys.forEach((journey, idx) => {
      if (idx === selectedIndex) return;
      journey.legs.forEach((leg) => {
        const coords = getCoords(leg);
        if (!coords) return;
        const line = L.polyline(coords, {
          renderer: canvasRendererRef.current ?? undefined,
          color: '#64748b',
          weight: 2.2,
          opacity: 0.25,
          dashArray: '5, 5',
        });
        line.on('click', () => onSelectRouteRef.current(idx));
        line.bindTooltip(
          `<strong>${escapeHtml(journey.strategyLabel)}</strong> · ${formatFareRange(journey.totalFareRupiah, journey.totalMaxFareRupiah)} (${formatDuration(journey.totalMinutes)})`,
          { sticky: true, direction: 'top' }
        );
        line.addTo(altLayer);
      });
    });

    const boundsPts: [number, number][] = [];
    const activeJourney = journeys[selectedIndex] ?? null;
    const transferSteps = new Map<string, number>();
    const activeStops = new Set<string>();
    if (origin) activeStops.add(origin.id);
    if (destination) activeStops.add(destination.id);

    if (activeJourney) {
      let stepNum = 1;
      activeJourney.legs.forEach((leg, legIdx) => {
        activeStops.add(leg.fromPlaceId);
        activeStops.add(leg.toPlaceId);
        if (legIdx > 0 && leg.fromPlaceId !== origin?.id && leg.fromPlaceId !== destination?.id) {
          if (!transferSteps.has(leg.fromPlaceId)) transferSteps.set(leg.fromPlaceId, stepNum++);
        }

        const coords = getCoords(leg);
        if (!coords) return;
        boundsPts.push(...coords);

        const style = MODE_STYLES[leg.mode];
        const fromP = placesMap.get(leg.fromPlaceId);
        const toP = placesMap.get(leg.toPlaceId);

        const casing = L.polyline(coords, {
          renderer: canvasRendererRef.current ?? undefined,
          color: '#ffffff',
          weight: style.weight + 3,
          opacity: 0.94,
          interactive: false,
        }).addTo(activeLayer);

        const stroke = L.polyline(coords, {
          renderer: canvasRendererRef.current ?? undefined,
          color: style.color,
          weight: style.weight,
          opacity: 0.96,
          dashArray: style.dashArray ?? undefined,
          lineCap: 'round',
          lineJoin: 'round',
        }).addTo(activeLayer);

        stroke.bindTooltip(
          `<div style="font-size:11.5px">
            <strong style="color:${style.color}">${escapeHtml(style.label)}</strong> · ${escapeHtml(shortPill(fromP?.name || leg.fromPlaceId))} → ${escapeHtml(shortPill(toP?.name || leg.toPlaceId))}<br/>
            <span>${formatFareRange(leg.fareRupiah, leg.fareMaxRupiah)} · ${formatDuration(leg.minutes)}</span>
          </div>`,
          { sticky: true, direction: 'top' }
        );

        stroke.on('mouseover', () => onHoverLegRef.current(legIdx));
        stroke.on('mouseout', () => onHoverLegRef.current(-1));

        legPolylinesRef.current.push({ legIdx, casing, stroke, weight: style.weight, coords });
      });
    } else {
      if (origin) boundsPts.push([origin.latitude, origin.longitude]);
      if (destination) boundsPts.push([destination.latitude, destination.longitude]);
    }

    // Zoom-aware + proximity-aware marker labels (showTransitLabels flips only at zoom >= 14)
    for (const place of placesMap.values()) {
      const isOrigin = place.id === origin?.id;
      const isDest = place.id === destination?.id;
      const stepNum = transferSteps.get(place.id);
      const isActive = activeStops.has(place.id);

      if (place.isCustom && !isOrigin && !isDest) continue;
      if (!showAllHubs && !isActive) continue;

      const tooCloseToEndpoint =
        (origin && haversineKm(place.latitude, place.longitude, origin.latitude, origin.longitude) < 1.3) ||
        (destination &&
          haversineKm(place.latitude, place.longitude, destination.latitude, destination.longitude) < 1.3);

      const cls = ['rw-marker'];
      let nodeHtml = '<span class="rw-marker-dot"></span>';
      let pillHtml = '';

      if (isOrigin) {
        cls.push('is-origin');
        pillHtml = `<span class="rw-marker-pill">${escapeHtml(shortPill(place.name))}</span>`;
      } else if (isDest) {
        cls.push('is-dest');
        pillHtml = `<span class="rw-marker-pill">${escapeHtml(shortPill(place.name))}</span>`;
      } else if (stepNum) {
        nodeHtml = `<span class="rw-marker-step">${stepNum}</span>`;
        if (showTransitLabels && !tooCloseToEndpoint) {
          pillHtml = `<span class="rw-marker-pill">${escapeHtml(shortPill(place.name))}</span>`;
        }
      } else {
        cls.push('is-hub');
      }

      const icon = L.divIcon({
        className: '',
        html: `<div class="${cls.join(' ')}">${nodeHtml}${pillHtml}</div>`,
        iconSize: [0, 0],
        iconAnchor: [0, 0],
      });

      const roleText = isOrigin
        ? 'Titik Berangkat'
        : isDest
          ? 'Titik Tujuan'
          : stepNum
            ? `Transit ${stepNum} · ${HUB_TYPE_LABELS[place.hubType]}`
            : HUB_TYPE_LABELS[place.hubType];

      const marker = L.marker([place.latitude, place.longitude], {
        icon,
        zIndexOffset: isOrigin || isDest ? 900 : stepNum ? 650 : 250,
      });

      marker.bindTooltip(`<strong>${escapeHtml(place.name)}</strong><br/>${escapeHtml(roleText)}`, {
        direction: 'top',
        offset: [0, -8],
      });

      // Interactive popup: lets users immediately set any station/terminal as Origin or Destination!
      const popupContainer = document.createElement('div');
      popupContainer.style.minWidth = '190px';
      popupContainer.innerHTML = `
        <div style="font-size:9.5px;font-weight:700;text-transform:uppercase;letter-spacing:0.04em;color:#0b4f56">${escapeHtml(roleText)}</div>
        <div style="font-weight:700;font-size:12.5px;color:#0f1722;margin:2px 0">${escapeHtml(place.name)}</div>
        <div style="font-size:11px;color:#64748b;margin-bottom:8px">${escapeHtml(place.address || place.city)}</div>
      `;

      if (!place.isCustom) {
        const btnRow = document.createElement('div');
        btnRow.style.display = 'flex';
        btnRow.style.gap = '6px';

        const fromBtn = document.createElement('button');
        fromBtn.type = 'button';
        fromBtn.textContent = 'Jadikan Asal';
        fromBtn.style.cssText =
          'flex:1;padding:4px 8px;border-radius:6px;border:1px solid #0b4f56;background:#0b4f56;color:#fff;font-size:10.5px;font-weight:600;cursor:pointer;';
        fromBtn.onclick = () => {
          onQuickPickRef.current('from', place);
          marker.closePopup();
        };

        const toBtn = document.createElement('button');
        toBtn.type = 'button';
        toBtn.textContent = 'Jadikan Tujuan';
        toBtn.style.cssText =
          'flex:1;padding:4px 8px;border-radius:6px;border:1px solid #cbd5e1;background:#fff;color:#0f1722;font-size:10.5px;font-weight:600;cursor:pointer;';
        toBtn.onclick = () => {
          onQuickPickRef.current('to', place);
          marker.closePopup();
        };

        btnRow.appendChild(fromBtn);
        btnRow.appendChild(toBtn);
        popupContainer.appendChild(btnRow);
      }

      marker.bindPopup(popupContainer);
      marker.addTo(markerLayer);
    }

    if (boundsPts.length >= 2) {
      boundsRef.current = L.latLngBounds(boundsPts);
      const corridorKey = `${origin?.latitude.toFixed(4)},${origin?.longitude.toFixed(4)}->${destination?.latitude.toFixed(4)},${destination?.longitude.toFixed(4)}|${journeys.length > 0 ? 'ready' : 'pending'}`;
      if (corridorKey !== lastCorridorKeyRef.current) {
        lastCorridorKeyRef.current = corridorKey;
        map.fitBounds(boundsRef.current, {
          paddingTopLeft: [84, 108],
          paddingBottomRight: [160, 72],
          maxZoom: 13,
          animate: true,
        });
      }
    }
  }, [hubs, origin, destination, journeys, selectedIndex, showAllHubs, showTransitLabels]);

  useEffect(() => {
    for (const item of legPolylinesRef.current) {
      if (highlightedLeg === -1) {
        item.stroke.setStyle({ weight: item.weight, opacity: 0.96 });
        item.casing.setStyle({ weight: item.weight + 3, opacity: 0.94 });
      } else if (item.legIdx === highlightedLeg) {
        item.stroke.setStyle({ weight: item.weight + 2, opacity: 1 });
        item.casing.setStyle({ weight: item.weight + 5, opacity: 1 });
        item.stroke.bringToFront();
      } else {
        item.stroke.setStyle({ weight: Math.max(2, item.weight - 1), opacity: 0.25 });
        item.casing.setStyle({ opacity: 0.2 });
      }
    }
  }, [highlightedLeg]);

  useEffect(() => {
    if (!focusedLegTrigger || !mapRef.current) return;
    const item = legPolylinesRef.current.find((l) => l.legIdx === focusedLegTrigger.legIdx);
    if (item && item.coords.length >= 2) {
      mapRef.current.fitBounds(L.latLngBounds(item.coords), {
        padding: [80, 80],
        maxZoom: 14,
        animate: true,
      });
    }
  }, [focusedLegTrigger]);

  const activeJourney = journeys[selectedIndex] ?? null;
  const approxKm =
    origin && destination
      ? Math.round(haversineKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude))
      : null;

  return (
    <section
      aria-label="Peta rute interaktif"
      className={`relative h-full w-full bg-[#e6edf2] overflow-hidden ${pickTarget ? 'rw-picking-map' : ''}`}
    >
      <div ref={containerRef} className="h-full w-full" />

      {/* Floating Active Route HUD (solid crisp surface — zero backdrop-blur GPU jank on map pan) */}
      {origin && destination && (
        <div className="absolute top-3 left-3 z-[500] max-w-[320px] rounded-xl bg-white/96 border border-slate-200/90 px-3.5 py-2.5 shadow-[0_8px_22px_-8px_rgba(15,23,42,0.14)]">
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#0b4f56]">
            {activeJourney ? `${activeJourney.strategyLabel} · ${activeJourney.legs.length} langkah` : 'Rute'}
          </div>
          <div className="text-[13px] font-bold text-[#0f1722] tracking-[-0.015em] mt-0.5 leading-snug">
            {shortPill(origin.name)} → {shortPill(destination.name)}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
            {activeJourney && (
              <>
                <span className="text-[#0f1722]">
                  {formatFareRange(activeJourney.totalFareRupiah, activeJourney.totalMaxFareRupiah)}
                </span>
                <span className="text-slate-300">·</span>
                <span>{formatDuration(activeJourney.totalMinutes)}</span>
                <span className="text-slate-300">·</span>
              </>
            )}
            {approxKm !== null && <span>~{approxKm.toLocaleString('id-ID')} km</span>}
          </div>
        </div>
      )}

      {/* Map Pick Mode Hint */}
      {pickTarget && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-[600] rounded-full bg-[#0f1722] text-white px-3.5 py-1.5 text-[11.5px] font-semibold shadow-lg flex items-center gap-2.5 whitespace-nowrap">
          <span>
            Klik titik mana saja di peta untuk lokasi{' '}
            <strong>{pickTarget === 'from' ? 'ASAL' : 'TUJUAN'}</strong>
          </span>
          <button
            type="button"
            onClick={onCancelPick}
            className="rounded-full bg-white/20 hover:bg-white/30 px-2 py-0.5 text-[10.5px] cursor-pointer"
          >
            Batal
          </button>
        </div>
      )}

      {/* Top-Right Useful Map Tools */}
      <div className="absolute top-3 right-3 z-[500] flex flex-col gap-1.5">
        {origin && destination && (
          <button
            type="button"
            onClick={() => {
              if (boundsRef.current && mapRef.current) {
                mapRef.current.fitBounds(boundsRef.current, {
                  paddingTopLeft: [68, 108],
                  paddingBottomRight: [148, 68],
                  maxZoom: 13,
                  animate: true,
                });
              }
            }}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-white border border-slate-200/90 text-[11px] font-semibold text-slate-700 shadow-sm cursor-pointer transition"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Fokus Rute</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowAllHubs((v) => !v)}
          title="Tampilkan titik stasiun, terminal, pool shuttle, dan bandara di peta (klik titik untuk jadikan Asal/Tujuan)"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shadow-sm cursor-pointer transition ${
            showAllHubs
              ? 'bg-[#e6f3f4] border-[#0b4f56]/35 text-[#0b4f56]'
              : 'bg-white/95 hover:bg-white border-slate-200/90 text-slate-700'
          }`}
        >
          <Layers className="w-3 h-3" />
          <span>Stasiun &amp; Terminal</span>
        </button>
      </div>

      {/* Bottom-Left Compact Legend */}
      <div className="hidden md:flex absolute bottom-3 left-3 right-14 z-[500] items-center flex-wrap gap-x-2.5 gap-y-1 w-fit max-w-[calc(100%-64px)] rounded-lg bg-white/96 border border-slate-200/90 px-2.5 py-1.5 shadow-sm">
        {LEGEND_MODES.map((m) => {
          const style = MODE_STYLES[m];
          return (
            <span key={m} className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600">
              <span
                className="w-3 inline-block rounded-full"
                style={
                  style.dashArray
                    ? { borderTop: `2px dashed ${style.color}`, height: 0 }
                    : { backgroundColor: style.color, height: 2.5 }
                }
              />
              <span>{style.label}</span>
            </span>
          );
        })}
      </div>
    </section>
  );
});
