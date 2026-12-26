import {
  assessLegFareRisk,
  calibrateUrbanOjekMinutes,
  canConnectByLand,
  estimateOjekFareRupiah,
  estimateWalkMinutes,
  haversineKm,
  isWalkable,
  MAX_WALK_MINUTES,
} from '../engine/fareModels';
import { attachParetoMetadata, computeOverallQuality, computeSignature } from '../engine/paretoPlanner';
import type { HubType, JourneyLeg, JourneyOption, PlacePoint, TransportMode } from '../types/transit';

const OSRM_TIMEOUT_MS = 2300;
const OSRM_TRANSIT_GEOM_TIMEOUT_MS = 3200;
const MAX_FALLBACK_OJEK_STRAIGHT_KM = 45;
const MAX_VALID_OJEK_ROAD_KM = 70;
const ROAD_TRANSIT_MODES = new Set<TransportMode>(['Shuttle', 'Bus', 'TransJakarta']);

export interface RoadMetrics {
  distanceKm: number;
  durationMinutes: number;
  geometry: [number, number][] | null;
  viaOsrm: boolean;
  crossesWater: boolean;
}

const roadCache = new Map<string, RoadMetrics>();
const transitGeomCache = new Map<string, [number, number][] | null>();

const CATEGORY_MAX_RADIUS_KM: Partial<Record<HubType, number>> = {
  TransJakartaStop: 5.5,
  KrlStation: 12,
  MrtStation: 10,
  LrtStation: 10,
  ShuttlePool: 22,
  BusTerminal: 30,
  HighSpeedRail: 28,
  TrainStation: 35,
  FerryPort: 30,
  Airport: 55,
};

const CATEGORY_MAX_HUBS: Partial<Record<HubType, number>> = {
  TrainStation: 2,
  BusTerminal: 2,
  ShuttlePool: 2,
  KrlStation: 2,
};

function cacheKey(fromLat: number, fromLon: number, toLat: number, toLon: number): string {
  return `${fromLat.toFixed(3)},${fromLon.toFixed(3)}->${toLat.toFixed(3)},${toLon.toFixed(3)}`;
}

export function getFastRoadEstimate(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): RoadMetrics {
  const key = cacheKey(fromLat, fromLon, toLat, toLon);
  const cached = roadCache.get(key);
  if (cached) return cached;

  const straightKm = haversineKm(fromLat, fromLon, toLat, toLon);
  const estKm = Math.max(0.15, straightKm * 1.32);
  return {
    distanceKm: estKm,
    durationMinutes: calibrateUrbanOjekMinutes(estKm, null),
    geometry: null,
    viaOsrm: false,
    crossesWater: !canConnectByLand(fromLat, fromLon, toLat, toLon),
  };
}

export async function getRoadMetrics(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number,
  signal?: AbortSignal
): Promise<RoadMetrics> {
  const key = cacheKey(fromLat, fromLon, toLat, toLon);
  const cached = roadCache.get(key);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    // Request steps=true so we detect OSM route=ferry water crossings and NEVER mislabel them as Ojek!
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLon.toFixed(5)},${fromLat.toFixed(5)};${toLon.toFixed(5)},${toLat.toFixed(5)}?overview=simplified&geometries=geojson&steps=true`;
    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route && Number.isFinite(route.distance) && Number.isFinite(route.duration)) {
        const steps: Array<{ mode?: string }> = (route.legs ?? []).flatMap(
          (l: { steps?: Array<{ mode?: string }> }) => l.steps ?? []
        );
        const crossesWater = steps.some((s) => (s.mode ?? '').toLowerCase() === 'ferry');
        const distanceKm = Math.max(0.15, route.distance / 1000);
        const durationMinutes = calibrateUrbanOjekMinutes(distanceKm, route.duration / 60);
        const geometry: [number, number][] | null = Array.isArray(route.geometry?.coordinates)
          ? route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng])
          : null;
        const result: RoadMetrics = { distanceKm, durationMinutes, geometry, viaOsrm: true, crossesWater };
        roadCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Haversine fallback below
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  const fallback = getFastRoadEstimate(fromLat, fromLon, toLat, toLon);
  if (!signal?.aborted) {
    roadCache.set(key, fallback);
  }
  return fallback;
}

/**
 * Synchronous Phase-1 access leg builder (0 ms network wait).
 * Enforces island-zone land-only guard AND realistic max motorcycle distance so
 * Ojek Online NEVER crosses the sea or travels 100+ km to a distant hub.
 */
export function buildInstantAccessLegs(
  customPoint: PlacePoint,
  hubs: PlacePoint[],
  direction: 'from' | 'to',
  maxCandidates = 10
): JourneyLeg[] {
  const ranked = hubs
    .filter((hub) => canConnectByLand(customPoint.latitude, customPoint.longitude, hub.latitude, hub.longitude))
    .map((hub) => ({
      hub,
      straightKm: haversineKm(customPoint.latitude, customPoint.longitude, hub.latitude, hub.longitude),
    }))
    .sort((a, b) => a.straightKm - b.straightKm);

  const selected: PlacePoint[] = [];
  const typeCounts = new Map<HubType, number>();

  for (const item of ranked) {
    const maxRadius = CATEGORY_MAX_RADIUS_KM[item.hub.hubType] ?? 25;
    if (item.straightKm > maxRadius) continue;

    const maxForType = CATEGORY_MAX_HUBS[item.hub.hubType] ?? 1;
    const current = typeCounts.get(item.hub.hubType) ?? 0;
    if (current >= maxForType) continue;

    typeCounts.set(item.hub.hubType, current + 1);
    selected.push(item.hub);
    if (selected.length >= maxCandidates) break;
  }

  // Only allow fallback to nearest same-island hub within realistic Ojek distance (<= 45 km)
  if (selected.length === 0 && ranked.length > 0) {
    selected.push(
      ...ranked
        .filter((r) => r.straightKm <= MAX_FALLBACK_OJEK_STRAIGHT_KM)
        .slice(0, 2)
        .map((r) => r.hub)
    );
  }

  const legs: JourneyLeg[] = [];
  for (const hub of selected) {
    const fromPt = direction === 'from' ? customPoint : hub;
    const toPt = direction === 'from' ? hub : customPoint;
    const road = getFastRoadEstimate(fromPt.latitude, fromPt.longitude, toPt.latitude, toPt.longitude);
    if (road.crossesWater || road.distanceKm > MAX_VALID_OJEK_ROAD_KM) continue;

    const kmLabel = `${road.distanceKm.toFixed(1)} km`;

    if (isWalkable(road.distanceKm)) {
      legs.push({
        fromPlaceId: fromPt.id,
        toPlaceId: toPt.id,
        mode: 'Walk',
        fareRupiah: 0,
        minutes: estimateWalkMinutes(road.distanceKm),
        boardingBufferMinutes: 0,
        fareQuality: 'Verified',
        note: `Jalan kaki ${kmLabel}`,
        geometry: road.geometry,
      });
    }

    legs.push({
      fromPlaceId: fromPt.id,
      toPlaceId: toPt.id,
      mode: 'Ojek',
      fareRupiah: estimateOjekFareRupiah(road.distanceKm),
      minutes: road.durationMinutes,
      boardingBufferMinutes: 0,
      fareQuality: 'Estimated',
      note: road.viaOsrm
        ? `Est. GoRide / GrabBike · ${kmLabel}`
        : `Est. GoRide / GrabBike · ~${kmLabel}`,
      geometry: road.geometry,
    });
  }

  return legs;
}

async function getRoadTransitGeometry(
  points: PlacePoint[],
  signal?: AbortSignal
): Promise<[number, number][] | null> {
  if (points.length < 2) return null;
  const key = points.map((p) => `${p.latitude.toFixed(3)},${p.longitude.toFixed(3)}`).join('->');
  if (transitGeomCache.has(key)) return transitGeomCache.get(key) ?? null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_TRANSIT_GEOM_TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener('abort', onAbort, { once: true });

  try {
    const coordList = points.map((p) => `${p.longitude.toFixed(5)},${p.latitude.toFixed(5)}`).join(';');
    const url = `https://router.project-osrm.org/route/v1/driving/${coordList}?overview=simplified&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = await res.json();
      const coords = data?.routes?.[0]?.geometry?.coordinates;
      if (Array.isArray(coords) && coords.length >= 2) {
        const polyline: [number, number][] = coords.map(([lng, lat]: [number, number]) => [lat, lng]);
        transitGeomCache.set(key, polyline);
        return polyline;
      }
    }
  } catch {
    // Graceful fallback: keep schematic polyline
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }

  if (!signal?.aborted) {
    transitGeomCache.set(key, null);
  }
  return null;
}

/**
 * Phase-2 progressive OSRM refinement:
 * - Fetches real street geometry + exact distance for displayed Ojek/Walk legs
 *   (dropping water-crossing Ojek and upgrading >30 min walks to Ojek).
 * - Fetches real highway/road geometry ONLY (without altering curated fares/durations)
 *   for Shuttle, Bus, and TransJakarta so coastal corridors like Semarang–Jepara follow
 *   actual roads on land instead of straight lines cutting across bays/sea.
 */
export async function refineJourneysWithOsrm(
  journeys: JourneyOption[],
  placesById: Map<string, PlacePoint>,
  allowedModes?: Set<TransportMode>,
  signal?: AbortSignal
): Promise<JourneyOption[] | null> {
  const pairMap = new Map<string, { from: PlacePoint; to: PlacePoint }>();
  const roadTransitMap = new Map<string, PlacePoint[]>();

  const roadTransitKey = (leg: JourneyLeg): string => {
    const via = leg.viaPlaceIds && leg.viaPlaceIds.length > 0 ? `:${leg.viaPlaceIds.join(',')}` : '';
    return `${leg.fromPlaceId}->${leg.toPlaceId}${via}`;
  };

  for (const j of journeys) {
    for (const leg of j.legs) {
      if (leg.geometry && leg.geometry.length >= 2) continue;
      const from = placesById.get(leg.fromPlaceId);
      const to = placesById.get(leg.toPlaceId);
      if (!from || !to) continue;

      if (leg.mode === 'Ojek' || leg.mode === 'Walk') {
        const key = `${leg.fromPlaceId}->${leg.toPlaceId}`;
        if (!pairMap.has(key)) pairMap.set(key, { from, to });
      } else if (ROAD_TRANSIT_MODES.has(leg.mode)) {
        const key = roadTransitKey(leg);
        if (!roadTransitMap.has(key)) {
          const waypoints: PlacePoint[] = [from];
          if (leg.viaPlaceIds) {
            for (const vid of leg.viaPlaceIds) {
              const vp = placesById.get(vid);
              if (vp) waypoints.push(vp);
            }
          }
          waypoints.push(to);
          roadTransitMap.set(key, waypoints);
        }
      }
    }
  }

  if (pairMap.size === 0 && roadTransitMap.size === 0) return null;

  const metricsByPair = new Map<string, RoadMetrics>();
  const transitGeomByKey = new Map<string, [number, number][] | null>();

  await Promise.all([
    ...Array.from(pairMap.entries()).map(async ([key, pair]) => {
      const m = await getRoadMetrics(
        pair.from.latitude,
        pair.from.longitude,
        pair.to.latitude,
        pair.to.longitude,
        signal
      );
      metricsByPair.set(key, m);
    }),
    ...Array.from(roadTransitMap.entries()).map(async ([key, points]) => {
      const geom = await getRoadTransitGeometry(points, signal);
      transitGeomByKey.set(key, geom);
    }),
  ]);

  if (signal?.aborted) return null;

  const ojekAllowed = !allowedModes || allowedModes.has('Ojek');
  const uniqueMap = new Map<string, JourneyOption>();

  for (const journey of journeys) {
    let invalid = false;
    let changed = false;

    const newLegs = journey.legs.map((leg) => {
      if (ROAD_TRANSIT_MODES.has(leg.mode) && (!leg.geometry || leg.geometry.length < 2)) {
        const geom = transitGeomByKey.get(roadTransitKey(leg));
        if (geom && geom.length >= 2) {
          changed = true;
          return { ...leg, geometry: geom };
        }
        return leg;
      }

      const m = metricsByPair.get(`${leg.fromPlaceId}->${leg.toPlaceId}`);
      if (!m) return leg;
      if (m.crossesWater || (leg.mode === 'Ojek' && m.distanceKm > MAX_VALID_OJEK_ROAD_KM)) {
        invalid = true;
        return leg;
      }
      if (!m.viaOsrm) return leg;
      changed = true;
      const kmLabel = `${m.distanceKm.toFixed(1)} km`;
      if (leg.mode === 'Walk') {
        const walkMins = estimateWalkMinutes(m.distanceKm);
        // Never recommend walking > 30 minutes: upgrade to Ojek Online instead
        if (walkMins > MAX_WALK_MINUTES) {
          if (!ojekAllowed || m.distanceKm > MAX_VALID_OJEK_ROAD_KM) {
            invalid = true;
            return leg;
          }
          const newFare = estimateOjekFareRupiah(m.distanceKm);
          const risk = assessLegFareRisk('Ojek', newFare, 'Estimated', null);
          return {
            ...leg,
            mode: 'Ojek' as const,
            fareRupiah: newFare,
            fareMaxRupiah: risk.maxFareRupiah,
            fareRiskNote: risk.reason,
            minutes: m.durationMinutes,
            boardingBufferMinutes: 4,
            fareQuality: 'Estimated' as const,
            note: leg.note?.includes('langsung')
              ? `GoRide / GrabBike langsung · ${kmLabel}`
              : `Est. GoRide / GrabBike · ${kmLabel}`,
            geometry: m.geometry,
          };
        }
        return {
          ...leg,
          minutes: walkMins,
          note: leg.note?.includes('langsung') ? `Jalan kaki langsung ${kmLabel}` : `Jalan kaki ${kmLabel}`,
          geometry: m.geometry,
        };
      }
      const newFare = estimateOjekFareRupiah(m.distanceKm);
      const risk = assessLegFareRisk('Ojek', newFare, leg.fareQuality, leg.note);
      return {
        ...leg,
        fareRupiah: newFare,
        fareMaxRupiah: risk.maxFareRupiah,
        fareRiskNote: risk.reason,
        minutes: m.durationMinutes,
        note: leg.note?.includes('langsung')
          ? `GoRide / GrabBike langsung · ${kmLabel}`
          : `Est. GoRide / GrabBike · ${kmLabel}`,
        geometry: m.geometry,
      };
    });

    if (invalid) continue;

    const updatedJourney: JourneyOption = !changed
      ? journey
      : (() => {
          const totalFareRupiah = newLegs.reduce((s, l) => s + l.fareRupiah, 0);
          const totalMaxFareRupiah = newLegs.reduce((s, l) => s + (l.fareMaxRupiah ?? l.fareRupiah), 0);
          const inVehicleMinutes = newLegs.reduce((s, l) => s + l.minutes, 0);
          const transferBufferMinutes = newLegs.reduce((s, l) => s + l.boardingBufferMinutes, 0);
          return {
            ...journey,
            signature: computeSignature(newLegs),
            totalFareRupiah,
            totalMaxFareRupiah,
            inVehicleMinutes,
            transferBufferMinutes,
            totalMinutes: inVehicleMinutes + transferBufferMinutes,
            overallQuality: computeOverallQuality(newLegs),
            legs: newLegs,
          };
        })();

    const existing = uniqueMap.get(updatedJourney.signature);
    if (!existing || updatedJourney.totalMinutes < existing.totalMinutes) {
      uniqueMap.set(updatedJourney.signature, updatedJourney);
    }
  }

  const candidates = Array.from(uniqueMap.values());
  // Re-run Pareto dominance pruning after OSRM updates / Walk->Ojek upgrades so strictly worse routes are removed
  const nonDominated = candidates.filter(
    (c, idx) =>
      !candidates.some(
        (o, oIdx) =>
          oIdx !== idx &&
          o.totalFareRupiah <= c.totalFareRupiah &&
          o.totalMinutes <= c.totalMinutes &&
          o.transferCount <= c.transferCount &&
          (o.totalFareRupiah < c.totalFareRupiah ||
            o.totalMinutes < c.totalMinutes ||
            o.transferCount < c.transferCount)
      )
  );

  const ordered = nonDominated.sort(
    (a, b) => a.totalFareRupiah - b.totalFareRupiah || a.totalMinutes - b.totalMinutes
  );
  return attachParetoMetadata(ordered);
}
