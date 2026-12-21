import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Maximize2, MapPin } from 'lucide-react';
import { HUB_TYPE_LABELS, MODE_STYLES } from '../../config/transitConfig';
import { haversineKm } from '../../engine/fareModels';
import type { JourneyLeg, JourneyOption, PlacePoint, TransportMode } from '../../types/transit';
import { formatDuration, formatRupiah } from '../../utils/format';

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
  onCancelPick: () => void;
}

const LEGEND_MODES: TransportMode[] = ['Shuttle', 'Train', 'Whoosh', 'MRT', 'Bus', 'Ferry', 'Flight', 'Ojek'];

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

export function TransitMap({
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
  onCancelPick,
}: TransitMapProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const altLayerRef = useRef<L.LayerGroup | null>(null);
  const activeLayerRef = useRef<L.LayerGroup | null>(null);
  const markerLayerRef = useRef<L.LayerGroup | null>(null);
  const legPolylinesRef = useRef<
    Array<{ legIdx: number; casing: L.Polyline; stroke: L.Polyline; weight: number; coords: [number, number][] }>
  >([]);
  const boundsRef = useRef<L.LatLngBounds | null>(null);
  const lastCorridorKeyRef = useRef<string>('');
  const pickTargetRef = useRef<'from' | 'to' | null>(null);

  const [showAllHubs, setShowAllHubs] = useState(true);
  const [zoomLevel, setZoomLevel] = useState(7);

  pickTargetRef.current = pickTarget;

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [-7.25, 110.2],
      zoom: 7,
      zoomControl: false,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    altLayerRef.current = L.layerGroup().addTo(map);
    activeLayerRef.current = L.layerGroup().addTo(map);
    markerLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pickTargetRef.current) {
        onMapPick(pickTargetRef.current, e.latlng.lat, e.latlng.lng);
      }
    });

    map.on('zoomend', () => setZoomLevel(map.getZoom()));
    mapRef.current = map;

    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(containerRef.current);

    return () => {
      ro.disconnect();
      map.remove();
      mapRef.current = null;
    };
  }, [onMapPick]);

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
    for (const h of hubs) placesMap.set(h.id, h);
    if (origin) placesMap.set(origin.id, origin);
    if (destination) placesMap.set(destination.id, destination);

    const getCoords = (leg: JourneyLeg): [number, number][] | null => {
      if (leg.geometry && leg.geometry.length >= 2) return leg.geometry;
      const a = placesMap.get(leg.fromPlaceId);
      const b = placesMap.get(leg.toPlaceId);
      if (!a || !b) return null;
      if (leg.viaPlaceIds && leg.viaPlaceIds.length > 0) {
        const pts: [number, number][] = [[a.latitude, a.longitude]];
        for (const vid of leg.viaPlaceIds) {
          const vp = placesMap.get(vid);
          if (vp) pts.push([vp.latitude, vp.longitude]);
        }
        pts.push([b.latitude, b.longitude]);
        return pts;
      }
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
          color: '#64748b',
          weight: 2.2,
          opacity: 0.25,
          dashArray: '5, 5',
        });
        line.on('click', () => onSelectRoute(idx));
        line.bindTooltip(
          `<strong>${escapeHtml(journey.strategyLabel)}</strong> · ${formatRupiah(journey.totalFareRupiah)} (${formatDuration(journey.totalMinutes)})`,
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
          color: '#ffffff',
          weight: style.weight + 3,
          opacity: 0.94,
          interactive: false,
        }).addTo(activeLayer);

        const stroke = L.polyline(coords, {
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
            <span>${formatRupiah(leg.fareRupiah)} · ${formatDuration(leg.minutes)}</span>
          </div>`,
          { sticky: true, direction: 'top' }
        );

        stroke.on('mouseover', () => onHoverLeg(legIdx));
        stroke.on('mouseout', () => onHoverLeg(-1));

        legPolylinesRef.current.push({ legIdx, casing, stroke, weight: style.weight, coords });
      });
    } else {
      if (origin) boundsPts.push([origin.latitude, origin.longitude]);
      if (destination) boundsPts.push([destination.latitude, destination.longitude]);
    }

    // Zoom-aware + proximity-aware marker labels: keep city/corridor zoom ultra-clean (numbered circles 1, 2, 3)
    // and reveal intermediate stop pills only when zoomed in closely (>= 14).
    const showTransitLabels = zoomLevel >= 14;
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
        cls.push('is-dimmed');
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
            ? `Transit #${stepNum} · ${HUB_TYPE_LABELS[place.hubType]}`
            : HUB_TYPE_LABELS[place.hubType];

      const marker = L.marker([place.latitude, place.longitude], {
        icon,
        zIndexOffset: isOrigin || isDest ? 900 : stepNum ? 650 : 100,
      });

      marker.bindTooltip(`<strong>${escapeHtml(place.name)}</strong><br/>${escapeHtml(roleText)}`, {
        direction: 'top',
        offset: [0, -8],
      });

      marker.bindPopup(
        `<div style="min-width:180px">
          <div style="font-size:10px;font-weight:700;text-transform:uppercase;color:#0d5259">${escapeHtml(roleText)}</div>
          <div style="font-weight:700;font-size:12.5px;margin:2px 0">${escapeHtml(place.name)}</div>
          <div style="font-size:11px;color:#475569">${escapeHtml(place.address || place.city)}</div>
        </div>`
      );
      marker.addTo(markerLayer);
    }

    if (boundsPts.length >= 2) {
      boundsRef.current = L.latLngBounds(boundsPts);
      const corridorKey = `${origin?.latitude.toFixed(4)},${origin?.longitude.toFixed(4)}->${destination?.latitude.toFixed(4)},${destination?.longitude.toFixed(4)}|${journeys.length > 0 ? 'ready' : 'pending'}`;
      if (corridorKey !== lastCorridorKeyRef.current) {
        lastCorridorKeyRef.current = corridorKey;
        map.fitBounds(boundsRef.current, {
          paddingTopLeft: [68, 108],
          paddingBottomRight: [148, 68],
          maxZoom: 13,
          animate: true,
        });
      }
    }
  }, [hubs, origin, destination, journeys, selectedIndex, showAllHubs, zoomLevel, onSelectRoute, onHoverLeg]);

  useEffect(() => {
    for (const item of legPolylinesRef.current) {
      if (highlightedLeg === -1) {
        item.stroke.setStyle({ weight: item.weight, opacity: 0.96 });
        item.casing.setStyle({ weight: item.weight + 3, opacity: 0.94 });
      } else if (item.legIdx === highlightedLeg) {
        item.stroke.setStyle({ weight: item.weight + 2.5, opacity: 1 });
        item.casing.setStyle({ weight: item.weight + 6, opacity: 1 });
        item.stroke.bringToFront();
      } else {
        item.stroke.setStyle({ weight: item.weight, opacity: 0.28 });
        item.casing.setStyle({ weight: item.weight + 2, opacity: 0.28 });
      }
    }
  }, [highlightedLeg]);

  useEffect(() => {
    if (!focusedLegTrigger || !mapRef.current) return;
    const item = legPolylinesRef.current.find((p) => p.legIdx === focusedLegTrigger.legIdx);
    if (item) {
      mapRef.current.fitBounds(L.latLngBounds(item.coords), { padding: [64, 64], maxZoom: 14, animate: true });
    }
  }, [focusedLegTrigger]);

  const activeJourney = journeys[selectedIndex] ?? null;
  const approxKm =
    origin && destination
      ? Math.round(haversineKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude))
      : null;

  return (
    <section
      aria-label="Peta Rute Multimodal"
      className={`relative w-full h-full bg-[#dfe7ee] ${pickTarget ? 'rw-picking-map' : ''}`}
    >
      <div ref={containerRef} className="w-full h-full z-0" />

      {/* Compact Top-Left Route HUD */}
      {origin && destination && (
        <div className="absolute top-3 left-3 z-[500] max-w-[310px] rounded-xl bg-white/94 backdrop-blur-md border border-slate-900/[0.08] px-3.5 py-2.5 shadow-[0_8px_22px_-8px_rgba(15,23,42,0.14)]">
          <div className="text-[9.5px] font-bold uppercase tracking-wider text-[#0d5259]">
            {activeJourney ? `${activeJourney.strategyLabel} · ${activeJourney.legs.length} segmen` : 'Rute'}
          </div>
          <div className="text-[13.5px] font-bold text-[#111922] tracking-[-0.015em] mt-0.5 leading-snug">
            {shortPill(origin.name)} → {shortPill(destination.name)}
          </div>
          <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[11px] font-semibold text-slate-500 tabular-nums">
            {activeJourney && (
              <>
                <span className="text-[#111922]">{formatRupiah(activeJourney.totalFareRupiah)}</span>
                <span>·</span>
                <span>{formatDuration(activeJourney.totalMinutes)}</span>
                <span>·</span>
              </>
            )}
            {approxKm !== null && <span>~{approxKm.toLocaleString('id-ID')} km</span>}
          </div>
        </div>
      )}

      {/* Map Pick Mode Hint */}
      {pickTarget && (
        <div className="absolute bottom-14 left-1/2 -translate-x-1/2 z-[600] rounded-full bg-[#111922] text-white px-3.5 py-1.5 text-[11.5px] font-semibold shadow-lg flex items-center gap-2.5 whitespace-nowrap">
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

      {/* Top-Right Compact Map Tools */}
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
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-white border border-slate-900/[0.08] text-[11px] font-semibold text-slate-700 shadow-sm cursor-pointer transition"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Fokus Rute</span>
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowAllHubs((v) => !v)}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold shadow-sm cursor-pointer transition ${
            showAllHubs
              ? 'bg-[#e7f3f4] border-[#0d5259]/30 text-[#0d5259]'
              : 'bg-white/95 hover:bg-white border-slate-900/[0.08] text-slate-700'
          }`}
        >
          <MapPin className="w-3 h-3" />
          <span>Hub Jaringan</span>
        </button>
      </div>

      {/* Bottom-Left Compact Legend (safe margin from right zoom controls) */}
      <div className="hidden md:flex absolute bottom-3 left-3 right-14 z-[500] items-center flex-wrap gap-x-2.5 gap-y-1 w-fit max-w-[calc(100%-64px)] rounded-lg bg-white/94 backdrop-blur-md border border-slate-900/[0.08] px-2.5 py-1.5 shadow-sm">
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
}
