import {
  calibrateUrbanOjekMinutes,
  estimateOjekFareRupiah,
  estimateWalkMinutes,
  haversineKm,
} from '../engine/fareModels';
import type { HubType, JourneyLeg, PlacePoint } from '../types/transit';

const OSRM_TIMEOUT_MS = 2300;

export interface RoadMetrics {
  distanceKm: number;
  durationMinutes: number;
  geometry: [number, number][] | null;
  viaOsrm: boolean;
}

const roadCache = new Map<string, RoadMetrics>();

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

export async function getRoadMetrics(
  fromLat: number,
  fromLon: number,
  toLat: number,
  toLon: number
): Promise<RoadMetrics> {
  const key = `${fromLat.toFixed(3)},${fromLon.toFixed(3)}->${toLat.toFixed(3)},${toLon.toFixed(3)}`;
  const cached = roadCache.get(key);
  if (cached) return cached;

  const straightKm = haversineKm(fromLat, fromLon, toLat, toLon);

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OSRM_TIMEOUT_MS);
  try {
    const url =
      `https://router.project-osrm.org/route/v1/driving/${fromLon.toFixed(5)},${fromLat.toFixed(5)};${toLon.toFixed(5)},${toLat.toFixed(5)}?overview=simplified&geometries=geojson`;
    const res = await fetch(url, { signal: controller.signal });
    if (res.ok) {
      const data = await res.json();
      const route = data?.routes?.[0];
      if (route && Number.isFinite(route.distance) && Number.isFinite(route.duration)) {
        const distanceKm = Math.max(0.15, route.distance / 1000);
        const durationMinutes = calibrateUrbanOjekMinutes(distanceKm, route.duration / 60);
        const geometry: [number, number][] | null = Array.isArray(route.geometry?.coordinates)
          ? route.geometry.coordinates.map(([lng, lat]: [number, number]) => [lat, lng])
          : null;
        const result: RoadMetrics = { distanceKm, durationMinutes, geometry, viaOsrm: true };
        roadCache.set(key, result);
        return result;
      }
    }
  } catch {
    // Haversine fallback below
  } finally {
    clearTimeout(timer);
  }

  const fallbackKm = Math.max(0.15, straightKm * 1.35);
  const fallback: RoadMetrics = {
    distanceKm: fallbackKm,
    durationMinutes: calibrateUrbanOjekMinutes(fallbackKm, null),
    geometry: null,
    viaOsrm: false,
  };
  roadCache.set(key, fallback);
  return fallback;
}

export async function buildCategoryAccessLegs(
  customPoint: PlacePoint,
  hubs: PlacePoint[],
  direction: 'from' | 'to',
  maxCandidates = 10
): Promise<JourneyLeg[]> {
  const ranked = hubs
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

  if (selected.length === 0 && ranked.length > 0) {
    selected.push(...ranked.slice(0, 2).map((r) => r.hub));
  }

  const groups = await Promise.all(
    selected.map(async (hub) => {
      const fromPt = direction === 'from' ? customPoint : hub;
      const toPt = direction === 'from' ? hub : customPoint;
      const road = await getRoadMetrics(fromPt.latitude, fromPt.longitude, toPt.latitude, toPt.longitude);
      const kmLabel = `${road.distanceKm.toFixed(1)} km`;
      const legs: JourneyLeg[] = [];

      if (road.distanceKm <= 1.8) {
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

      return legs;
    })
  );

  return groups.flat();
}
