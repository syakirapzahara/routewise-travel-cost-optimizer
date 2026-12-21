/**
 * Dual-Provider Specific Indonesia Location Geocoder (Nominatim OSM + Photon Fallback).
 *
 * Allows users to search ANY specific place in Indonesia — universities, malls,
 * cafes, hotels, streets, offices, housing complexes — rather than picking from
 * a fixed list of transit hubs.
 */

import { HUB_TYPE_LABELS } from '../config/transitConfig';
import type { PlacePoint } from '../types/transit';

const INDONESIA_BBOX = '95,-11,141,6';
const TIMEOUT_MS = 3800;

const searchCache = new Map<string, PlacePoint[]>();

async function fetchJson(url: string, timeoutMs: number, externalSignal?: AbortSignal): Promise<unknown> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onAbort, { once: true });
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json', 'Accept-Language': 'id,en' },
      signal: controller.signal,
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onAbort);
  }
}

interface NominatimItem {
  display_name?: string;
  name?: string;
  lat: string;
  lon: string;
  type?: string;
  class?: string;
  address?: Record<string, string>;
}

function formatNominatimBadge(item: NominatimItem): string {
  const t = (item.type || '').toLowerCase();
  if (t.includes('university') || t.includes('college') || t.includes('school')) return 'Kampus';
  if (t.includes('station') || t.includes('halt') || t.includes('bus_station')) return 'Transit';
  if (t.includes('mall') || t.includes('marketplace') || t.includes('supermarket')) return 'Belanja';
  if (t.includes('hospital') || t.includes('clinic')) return 'Kesehatan';
  if (t.includes('hotel') || t.includes('resort') || t.includes('hostel')) return 'Penginapan';
  if (item.class === 'highway') return 'Jalan';
  return 'Lokasi Spesifik';
}

async function queryNominatim(query: string, signal?: AbortSignal): Promise<PlacePoint[]> {
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=id&addressdetails=1&limit=7&q=${encodeURIComponent(query)}`;
  const raw = (await fetchJson(url, TIMEOUT_MS, signal)) as NominatimItem[];
  if (!Array.isArray(raw)) return [];

  return raw
    .map((item): PlacePoint => {
      const addr = item.address || {};
      const primary =
        item.name ||
        addr.amenity ||
        addr.building ||
        addr.road ||
        addr.suburb ||
        item.display_name?.split(',')[0] ||
        'Lokasi';

      const city = addr.city || addr.town || addr.county || addr.regency || addr.state || 'Indonesia';
      const detailParts = [
        addr.road && addr.road !== primary ? addr.road : null,
        addr.suburb || addr.village || addr.neighbourhood,
        addr.city || addr.town || addr.county,
        addr.state,
      ]
        .filter(Boolean)
        .filter((v, i, arr) => arr.indexOf(v) === i);

      return {
        id: `OSM_${item.lat}_${item.lon}`,
        code: 'PIN',
        hubType: 'ExactLocation',
        name: primary.trim(),
        address: detailParts.slice(0, 3).join(', ') || item.display_name || city,
        city,
        latitude: Number(item.lat),
        longitude: Number(item.lon),
        isCustom: true,
        badge: formatNominatimBadge(item),
      };
    })
    .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
}

interface PhotonFeature {
  geometry?: { coordinates?: [number, number] };
  properties?: Record<string, string>;
}

async function queryPhoton(query: string, signal?: AbortSignal): Promise<PlacePoint[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=7&bbox=${INDONESIA_BBOX}`;
  const data = (await fetchJson(url, TIMEOUT_MS, signal)) as { features?: PhotonFeature[] };
  const features = Array.isArray(data?.features) ? data.features : [];

  return features
    .map((f, i): PlacePoint => {
      const props = f.properties || {};
      const [lon, lat] = f.geometry?.coordinates || [0, 0];
      const primary = props.name || props.street || props.district || props.city || 'Lokasi';
      const city = props.city || props.county || props.state || 'Indonesia';
      const addrParts = [props.street, props.district, props.city || props.county, props.state]
        .filter(Boolean)
        .filter((v, idx, arr) => arr.indexOf(v) === idx);

      return {
        id: `PHOTON_${i}_${lat}_${lon}`,
        code: 'PIN',
        hubType: 'ExactLocation',
        name: primary,
        address: addrParts.slice(0, 3).join(', ') || city,
        city,
        latitude: Number(lat),
        longitude: Number(lon),
        isCustom: true,
        badge: 'Lokasi Spesifik',
      };
    })
    .filter((p) => Number.isFinite(p.latitude) && Number.isFinite(p.longitude));
}

/**
 * Searches ANY specific place in Indonesia via live OpenStreetMap geocoders first,
 * supplemented by matching transit hubs below if relevant.
 */
export async function searchSpecificPlaces(
  query: string,
  knownHubs: PlacePoint[],
  signal?: AbortSignal
): Promise<{ results: PlacePoint[]; searchedLive: boolean }> {
  const trimmed = query.trim();
  const qLower = trimmed.toLowerCase();

  const matchingHubs = knownHubs
    .filter(
      (h) =>
        qLower.length > 0 &&
        (h.name.toLowerCase().includes(qLower) ||
          (h.address && h.address.toLowerCase().includes(qLower)) ||
          h.city.toLowerCase().includes(qLower) ||
          h.id.toLowerCase() === qLower)
    )
    .slice(0, 3)
    .map((h) => ({
      ...h,
      badge: HUB_TYPE_LABELS[h.hubType] || 'Hub Transit',
    }));

  if (trimmed.length < 2) {
    return { results: [], searchedLive: false };
  }

  if (searchCache.has(qLower)) {
    const cached = searchCache.get(qLower)!;
    return { results: [...cached, ...matchingHubs].slice(0, 8), searchedLive: true };
  }

  const [nomRes, phoRes] = await Promise.allSettled([
    queryNominatim(trimmed, signal),
    queryPhoton(trimmed, signal),
  ]);

  const combinedLive: PlacePoint[] = [];
  const nomList = nomRes.status === 'fulfilled' ? nomRes.value : [];
  const phoList = phoRes.status === 'fulfilled' ? phoRes.value : [];

  // Interleave Nominatim first (strong Indonesian POI coverage), deduplicating near-identical coords
  for (const cand of [...nomList, ...phoList]) {
    const duplicate = combinedLive.some(
      (existing) =>
        Math.abs(existing.latitude - cand.latitude) < 0.0018 &&
        Math.abs(existing.longitude - cand.longitude) < 0.0018
    );
    if (!duplicate) combinedLive.push(cand);
  }

  if (combinedLive.length > 0) {
    searchCache.set(qLower, combinedLive);
  }

  return {
    results: [...combinedLive, ...matchingHubs].slice(0, 8),
    searchedLive: combinedLive.length > 0,
  };
}

/**
 * Reverse-geocodes any map click coordinate into a specific street/place address.
 */
export async function reverseGeocode(lat: number, lon: number): Promise<PlacePoint> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat.toFixed(6)}&lon=${lon.toFixed(6)}&addressdetails=1`;
    const item = (await fetchJson(url, TIMEOUT_MS)) as NominatimItem;
    if (item && (item.name || item.address)) {
      const addr = item.address || {};
      const name =
        item.name ||
        addr.amenity ||
        addr.building ||
        addr.road ||
        addr.suburb ||
        `Titik (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
      const city = addr.city || addr.town || addr.county || addr.state || 'Indonesia';
      const detail = [addr.road, addr.suburb || addr.village, city]
        .filter(Boolean)
        .filter((v, i, arr) => arr.indexOf(v) === i)
        .join(', ');
      return {
        id: 'CUSTOM',
        code: 'PIN',
        hubType: 'ExactLocation',
        name,
        address: detail || item.display_name || city,
        city,
        latitude: lat,
        longitude: lon,
        isCustom: true,
      };
    }
  } catch {
    // Fall back to Photon reverse
  }

  try {
    const url = `https://photon.komoot.io/reverse?lat=${lat.toFixed(5)}&lon=${lon.toFixed(5)}`;
    const data = (await fetchJson(url, TIMEOUT_MS)) as { features?: PhotonFeature[] };
    const props = data?.features?.[0]?.properties;
    if (props) {
      const name = props.name || props.street || props.district || `Titik (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
      const city = props.city || props.county || props.state || 'Indonesia';
      return {
        id: 'CUSTOM',
        code: 'PIN',
        hubType: 'ExactLocation',
        name,
        address: [props.street, props.district, city].filter(Boolean).join(', '),
        city,
        latitude: lat,
        longitude: lon,
        isCustom: true,
      };
    }
  } catch {
    // Coordinate fallback
  }

  return {
    id: 'CUSTOM',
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
