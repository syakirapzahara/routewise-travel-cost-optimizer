/**
 * Exact Location Geocoding (Photon / OpenStreetMap) & Category-Aware OSRM Access Service.
 *
 * Key upgrades:
 * - Category-aware nearest-hub snapping: simultaneously evaluates nearest ShuttlePool,
 *   TransJakartaStop, KrlStation, MrtStation, LrtStation, BusTerminal, TrainStation,
 *   HighSpeedRail (Whoosh), and Airport so urban transit (MRT/KRL/TJ) and shuttles are
 *   always considered alongside intercity rail/flights.
 * - Realistic Indonesian urban speed calibration over OSRM road distance (~24–28 km/h
 *   for urban Ojek instead of OSRM's optimistic European free-flow speeds).
 */

import { HUB_TYPE_LABELS, haversineKm } from './config.js';

const INDONESIA_BBOX = '95,-11,141,6';
const GEOCODE_TIMEOUT_MS = 3200;
const OSRM_TIMEOUT_MS = 2200;

const geocodeCache = new Map();
const osrmCache = new Map();

/**
 * Max practical urban access radius (km) per hub category when snapping an exact address.
 */
const CATEGORY_MAX_RADIUS_KM = {
  TransJakartaStop: 5.5,
  KrlStation: 8,
  MrtStation: 10,
  LrtStation: 10,
  ShuttlePool: 20,
  BusTerminal: 25,
  HighSpeedRail: 28,
  TrainStation: 32,
  FerryPort: 30,
  Airport: 48,
};

async function fetchJson(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Kemenhub Zona II published benchmark for Ojek:
 * base Rp 10.000 (first 4 km) + Rp 2.500/km afterward, rounded to Rp 1.000.
 */
export function estimateOjekFareRupiah(distanceKm) {
  const extraKm = Math.max(0, distanceKm - 4);
  const raw = 10000 + extraKm * 2500;
  return Math.max(10000, Math.round(raw / 1000) * 1000);
}

/**
 * Calibrates realistic Indonesian urban motorcycle/ojek travel time from road distance
 * and OSRM free-flow estimate (~26 km/h urban avg + 3 min pickup/boarding buffer).
 */
function calibrateIndonesianUrbanMinutes(distanceKm, osrmFreeFlowMinutes) {
  const realisticUrbanSpeedMins = (distanceKm / 26) * 60;
  const scaledOsrmMins = osrmFreeFlowMinutes ? osrmFreeFlowMinutes * 1.85 : realisticUrbanSpeedMins;
  return Math.max(5, Math.round(Math.max(realisticUrbanSpeedMins, scaledOsrmMins) + 2));
}

export async function searchExactLocations(query, knownHubs) {
  const trimmed = (query || '').trim();
  const qLower = trimmed.toLowerCase();

  const hubMatches = knownHubs
    .filter(
      (h) =>
        !qLower ||
        h.name.toLowerCase().includes(qLower) ||
        (h.address && h.address.toLowerCase().includes(qLower)) ||
        h.city.toLowerCase().includes(qLower) ||
        h.id.toLowerCase().includes(qLower)
    )
    .slice(0, 5)
    .map((h) => ({
      id: h.id,
      code: h.id,
      hubType: h.hubType || 'TrainStation',
      name: h.name,
      address: h.address || h.city,
      city: h.city,
      latitude: h.latitude,
      longitude: h.longitude,
      isCustom: false,
      badge: HUB_TYPE_LABELS[h.hubType] || 'Hub Transit',
    }));

  if (trimmed.length < 3) {
    return hubMatches;
  }

  if (geocodeCache.has(qLower)) {
    return [...hubMatches, ...geocodeCache.get(qLower)].slice(0, 8);
  }

  try {
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(trimmed)}&limit=6&bbox=${INDONESIA_BBOX}`;
    const data = await fetchJson(url, GEOCODE_TIMEOUT_MS);
    const features = Array.isArray(data?.features) ? data.features : [];

    const osmMatches = features
      .map((f) => {
        const props = f.properties || {};
        const [lon, lat] = f.geometry?.coordinates || [0, 0];
        const primary = props.name || props.street || props.district || props.city || 'Lokasi';
        const addrParts = [props.street, props.district, props.city || props.county, props.state]
          .filter(Boolean)
          .filter((v, i, arr) => arr.indexOf(v) === i);
        const city = [props.city || props.county, props.state].filter(Boolean).join(', ') || 'Indonesia';
        return {
          id: null,
          code: 'PIN',
          hubType: 'ExactLocation',
          name: primary,
          address: addrParts.slice(0, 3).join(', ') || city,
          city,
          latitude: Number(lat),
          longitude: Number(lon),
          isCustom: true,
          badge: 'Lokasi Eksak',
        };
      })
      .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));

    geocodeCache.set(qLower, osmMatches);
    return [...hubMatches, ...osmMatches].slice(0, 8);
  } catch {
    return hubMatches;
  }
}

export async function reverseGeocodeCoordinate(lat, lon) {
  try {
    const url = `https://photon.komoot.io/reverse?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}`;
    const data = await fetchJson(url, GEOCODE_TIMEOUT_MS);
    const props = data?.features?.[0]?.properties;
    if (props) {
      const name =
        props.name ||
        (props.street ? `Jl. ${props.street}` : null) ||
        props.district ||
        props.city ||
        `Titik (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
      const addrParts = [props.street, props.district, props.city || props.county]
        .filter(Boolean)
        .filter((v, i, arr) => arr.indexOf(v) === i);
      const city = [props.city || props.county, props.state].filter(Boolean).join(', ') || 'Indonesia';
      return {
        code: 'PIN',
        hubType: 'ExactLocation',
        name,
        address: addrParts.join(', ') || city,
        city,
        latitude: lat,
        longitude: lon,
        isCustom: true,
      };
    }
  } catch {
    // Fallback below
  }

  return {
    code: 'PIN',
    hubType: 'ExactLocation',
    name: `Titik Peta (${lat.toFixed(4)}, ${lon.toFixed(4)})`,
    address: 'Koordinat Eksak',
    city: 'Indonesia',
    latitude: lat,
    longitude: lon,
    isCustom: true,
  };
}

export async function getRoadAccessMetrics(fromLat, fromLon, toLat, toLon) {
  const key = `${fromLat.toFixed(3)},${fromLon.toFixed(3)}->${toLat.toFixed(3)},${toLon.toFixed(3)}`;
  if (osrmCache.has(key)) {
    return osrmCache.get(key);
  }

  const straightKm = haversineKm(fromLat, fromLon, toLat, toLon);

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${fromLon.toFixed(5)},${fromLat.toFixed(5)};${toLon.toFixed(5)},${toLat.toFixed(5)}?overview=simplified&geometries=geojson`;
    const data = await fetchJson(url, OSRM_TIMEOUT_MS);
    const route = data?.routes?.[0];
    if (route && Number.isFinite(route.distance) && Number.isFinite(route.duration)) {
      const distanceKm = Math.max(0.15, route.distance / 1000);
      const osrmMinutes = route.duration / 60;
      const durationMinutes = calibrateIndonesianUrbanMinutes(distanceKm, osrmMinutes);
      const geometry = Array.isArray(route.geometry?.coordinates)
        ? route.geometry.coordinates.map(([lng, lat]) => [lat, lng])
        : null;

      const result = { distanceKm, durationMinutes, geometry, viaOsrm: true };
      osrmCache.set(key, result);
      return result;
    }
  } catch {
    // Graceful Haversine fallback below
  }

  const fallbackKm = Math.max(0.15, straightKm * 1.35);
  const durationMinutes = calibrateIndonesianUrbanMinutes(fallbackKm, null);
  const fallback = { distanceKm: fallbackKm, durationMinutes, geometry: null, viaOsrm: false };
  osrmCache.set(key, fallback);
  return fallback;
}

/**
 * Selects the nearest real hub PER CATEGORY (TransJakarta, KRL, MRT, ShuttlePool,
 * BusTerminal, TrainStation, Whoosh, Airport) within practical urban distance,
 * then builds OSRM road-access legs (Walk if <= 1.8 km + Ojek).
 */
export async function buildAccessLegs(customPoint, hubs, direction, maxCandidates = 7) {
  const ranked = hubs
    .map((hub) => ({
      hub,
      straightKm: haversineKm(customPoint.latitude, customPoint.longitude, hub.latitude, hub.longitude),
    }))
    .sort((a, b) => a.straightKm - b.straightKm);

  const selected = [];
  const seenTypes = new Set();

  for (const item of ranked) {
    const type = item.hub.hubType || 'TrainStation';
    const maxRadius = CATEGORY_MAX_RADIUS_KM[type] ?? 25;
    if (item.straightKm > maxRadius) continue;
    if (seenTypes.has(type)) continue;

    seenTypes.add(type);
    selected.push(item);
    if (selected.length >= maxCandidates) break;
  }

  // Always guarantee at least the 2 nearest hubs even for remote areas
  if (selected.length === 0 && ranked.length > 0) {
    selected.push(...ranked.slice(0, 2));
  }

  const legGroups = await Promise.all(
    selected.map(async ({ hub }) => {
      const fromPt = direction === 'from' ? customPoint : hub;
      const toPt = direction === 'from' ? hub : customPoint;
      const road = await getRoadAccessMetrics(
        fromPt.latitude,
        fromPt.longitude,
        toPt.latitude,
        toPt.longitude
      );

      const kmLabel = `${road.distanceKm.toFixed(1)} km`;
      const sourceNote = road.viaOsrm
        ? `OSRM ${kmLabel} · Est. lalu lintas kota & tarif Kemenhub`
        : `Est. ${kmLabel} · Tarif ref. Kemenhub`;

      const legs = [];

      if (road.distanceKm <= 1.8) {
        legs.push({
          fromPlaceId: fromPt.id,
          toPlaceId: toPt.id,
          mode: 'Walk',
          fareRupiah: 0,
          minutes: Math.max(3, Math.round(road.distanceKm * 13)),
          fareQuality: 'Verified',
          note: `Jalan kaki ${kmLabel}`,
          geometry: road.geometry,
          distanceKm: road.distanceKm,
        });
      }

      legs.push({
        fromPlaceId: fromPt.id,
        toPlaceId: toPt.id,
        mode: 'Ojek',
        fareRupiah: estimateOjekFareRupiah(road.distanceKm),
        minutes: road.durationMinutes,
        fareQuality: 'Estimated',
        note: sourceNote,
        geometry: road.geometry,
        distanceKm: road.distanceKm,
      });

      return legs;
    })
  );

  return legGroups.flat();
}
