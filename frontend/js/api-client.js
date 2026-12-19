/**
 * RouteWise API Client (Hub-to-Hub + Exact Location Door-to-Door)
 *
 * Connects to RouteWise.Api when running locally:
 *   - GET /api/places
 *   - GET /api/journeys?from=...&to=...
 *   - GET /api/journeys/cheapest?from=...&to=...
 *
 * For Exact Locations (custom address / map pin), dynamically computes OSRM
 * first-mile / last-mile legs and runs multi-criteria Pareto optimization.
 */

import { DEFAULT_API_BASE_URL, haversineKm } from './config.js';
import {
  PREVIEW_PLACES,
  computeOverallQuality,
  findParetoPreviewJourneys,
  tagParetoStrategies,
} from './seed-network.js';
import {
  buildAccessLegs,
  estimateOjekFareRupiah,
  getRoadAccessMetrics,
} from './location-service.js';

const STORAGE_KEY = 'routewise.apiBaseUrl';
const FETCH_TIMEOUT_MS = 2600;

async function fetchJsonWithTimeout(url) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    if (!res.ok) {
      const err = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function normalizePlace(p) {
  const id = p.id ?? p.Id;
  return {
    id,
    code: id,
    name: p.name ?? p.Name,
    city: p.city ?? p.City,
    latitude: Number(p.latitude ?? p.Latitude),
    longitude: Number(p.longitude ?? p.Longitude),
    isCustom: false,
  };
}

function normalizeJourney(j) {
  const rawLegs = j.legs ?? j.Legs ?? [];
  return {
    fromPlaceId: j.fromPlaceId ?? j.FromPlaceId,
    toPlaceId: j.toPlaceId ?? j.ToPlaceId,
    totalFareRupiah: Number(j.totalFareRupiah ?? j.TotalFareRupiah),
    totalMinutes: Number(j.totalMinutes ?? j.TotalMinutes),
    transferCount: Number(j.transferCount ?? j.TransferCount),
    overallQuality: j.overallQuality ?? j.OverallQuality ?? 'Estimated',
    legs: rawLegs.map((l) => ({
      fromPlaceId: l.fromPlaceId ?? l.FromPlaceId,
      toPlaceId: l.toPlaceId ?? l.ToPlaceId,
      mode: l.mode ?? l.Mode,
      fareRupiah: Number(l.fareRupiah ?? l.FareRupiah),
      minutes: Number(l.minutes ?? l.Minutes),
      fareQuality: l.fareQuality ?? l.FareQuality ?? 'Estimated',
      note: l.note ?? l.Note ?? null,
      geometry: l.geometry ?? null,
    })),
    sourceMode: 'live',
  };
}

export class RouteWiseApiClient {
  constructor() {
    this.baseUrl = (localStorage.getItem(STORAGE_KEY) || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
    this.mode = 'checking'; // 'live' | 'preview' | 'checking'
    this.forcePreview = false;
    this.lastError = null;
  }

  setBaseUrl(url) {
    this.baseUrl = (url || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, '');
    localStorage.setItem(STORAGE_KEY, this.baseUrl);
  }

  async loadPlaces() {
    if (this.forcePreview) {
      this.mode = 'preview';
      this.lastError = null;
      return {
        places: PREVIEW_PLACES.map((p) => ({ ...p, code: p.id, isCustom: false })),
        mode: 'preview',
      };
    }

    try {
      const data = await fetchJsonWithTimeout(`${this.baseUrl}/api/places`);
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('Empty places payload from API');
      }
      this.mode = 'live';
      this.lastError = null;
      return { places: data.map(normalizePlace), mode: 'live' };
    } catch (err) {
      this.mode = 'preview';
      this.lastError = err.name === 'AbortError' ? 'API lokal tidak merespons' : err.message;
      return {
        places: PREVIEW_PLACES.map((p) => ({ ...p, code: p.id, isCustom: false })),
        mode: 'preview',
        error: this.lastError,
      };
    }
  }

  async searchJourneys(fromPoint, toPoint, allowedModesSet, hubs) {
    if (!fromPoint || !toPoint) {
      return { journeys: [], mode: this.mode, notice: null };
    }

    const sameHub = !fromPoint.isCustom && !toPoint.isCustom && fromPoint.id === toPoint.id;
    const sameCoords =
      haversineKm(fromPoint.latitude, fromPoint.longitude, toPoint.latitude, toPoint.longitude) < 0.08;

    if (sameHub || sameCoords) {
      return {
        journeys: [],
        mode: this.mode,
        notice: 'Titik asal dan tujuan terlalu dekat atau sama. Pilih dua lokasi berbeda.',
        isValidationError: true,
      };
    }

    const usesExactLocation = Boolean(fromPoint.isCustom || toPoint.isCustom);

    // Build virtual OSRM first-mile / last-mile edges per hub category (TJ, KRL, MRT, Shuttle, Terminal, KAI, Whoosh, Airport)
    const extraConnections = [];
    if (fromPoint.isCustom) {
      const firstMile = await buildAccessLegs(fromPoint, hubs, 'from', 7);
      extraConnections.push(...firstMile);
    }
    if (toPoint.isCustom) {
      const lastMile = await buildAccessLegs(toPoint, hubs, 'to', 7);
      extraConnections.push(...lastMile);
    }

    // If points are within short regional range (<= 48 km), also allow Direct Ojek / Walk comparison
    const straightKm = haversineKm(
      fromPoint.latitude,
      fromPoint.longitude,
      toPoint.latitude,
      toPoint.longitude
    );
    if (straightKm <= 48) {
      const directRoad = await getRoadAccessMetrics(
        fromPoint.latitude,
        fromPoint.longitude,
        toPoint.latitude,
        toPoint.longitude
      );
      if (directRoad.distanceKm <= 2.2) {
        extraConnections.push({
          fromPlaceId: fromPoint.id,
          toPlaceId: toPoint.id,
          mode: 'Walk',
          fareRupiah: 0,
          minutes: Math.max(3, Math.round(directRoad.distanceKm * 13)),
          fareQuality: 'Verified',
          note: `Jalan kaki langsung ${directRoad.distanceKm.toFixed(1)} km`,
          geometry: directRoad.geometry,
        });
      }
      if (directRoad.distanceKm <= 65) {
        extraConnections.push({
          fromPlaceId: fromPoint.id,
          toPlaceId: toPoint.id,
          mode: 'Ojek',
          fareRupiah: estimateOjekFareRupiah(directRoad.distanceKm),
          minutes: directRoad.durationMinutes,
          fareQuality: 'Estimated',
          note: directRoad.viaOsrm
            ? `OSRM langsung ${directRoad.distanceKm.toFixed(1)} km · Tarif ref. Kemenhub`
            : `Est. langsung ${directRoad.distanceKm.toFixed(1)} km · Tarif ref. Kemenhub`,
          geometry: directRoad.geometry,
        });
      }
    }

    // Pure Hub-to-Hub against Live ASP.NET Core API
    if (!usesExactLocation && this.mode === 'live' && !this.forcePreview) {
      try {
        const multiUrl = `${this.baseUrl}/api/journeys?from=${encodeURIComponent(fromPoint.id)}&to=${encodeURIComponent(toPoint.id)}`;
        const multiData = await fetchJsonWithTimeout(multiUrl);
        const rawList = Array.isArray(multiData) ? multiData : multiData.journeys ?? [];
        const normalized = rawList
          .map(normalizeJourney)
          .filter((j) => j.legs.every((l) => !allowedModesSet || allowedModesSet.has(l.mode)));
        return {
          journeys: tagParetoStrategies(normalized),
          mode: 'live',
          notice: null,
        };
      } catch (multiErr) {
        if (multiErr.status === 404 || multiErr.status === 405) {
          try {
            const cheapestUrl = `${this.baseUrl}/api/journeys/cheapest?from=${encodeURIComponent(fromPoint.id)}&to=${encodeURIComponent(toPoint.id)}`;
            const single = await fetchJsonWithTimeout(cheapestUrl);
            const journey = normalizeJourney(single);
            const ok = journey.legs.every((l) => !allowedModesSet || allowedModesSet.has(l.mode));
            return {
              journeys: ok ? tagParetoStrategies([journey]) : [],
              mode: 'live',
              notice: 'RouteWise.Api v1 aktif (Dijkstra termurah dari SQL Server).',
            };
          } catch (singleErr) {
            if (singleErr.status === 404) {
              return { journeys: [], mode: 'live', notice: null };
            }
            this.mode = 'preview';
            this.lastError = singleErr.message;
          }
        } else {
          this.mode = 'preview';
          this.lastError = multiErr.message;
        }
      }
    }

    // Exact-location hybrid with Live API v1: chain nearest hub cheapest route + OSRM access legs
    if (usesExactLocation && this.mode === 'live' && !this.forcePreview) {
      const fromHub = fromPoint.isCustom
        ? extraConnections.find((c) => c.fromPlaceId === fromPoint.id && c.mode === 'Ojek')?.toPlaceId
        : fromPoint.id;
      const toHub = toPoint.isCustom
        ? extraConnections.find((c) => c.toPlaceId === toPoint.id && c.mode === 'Ojek')?.fromPlaceId
        : toPoint.id;

      if (fromHub && toHub && fromHub !== toHub) {
        try {
          const cheapestUrl = `${this.baseUrl}/api/journeys/cheapest?from=${encodeURIComponent(fromHub)}&to=${encodeURIComponent(toHub)}`;
          const core = normalizeJourney(await fetchJsonWithTimeout(cheapestUrl));
          const legs = [];
          if (fromPoint.isCustom) {
            const first = extraConnections.find(
              (c) => c.fromPlaceId === fromPoint.id && c.toPlaceId === fromHub && (!allowedModesSet || allowedModesSet.has(c.mode))
            );
            if (first) legs.push(first);
          }
          legs.push(...core.legs);
          if (toPoint.isCustom) {
            const last = extraConnections.find(
              (c) => c.fromPlaceId === toHub && c.toPlaceId === toPoint.id && (!allowedModesSet || allowedModesSet.has(c.mode))
            );
            if (last) legs.push(last);
          }
          const valid = legs.length > 0 && legs.every((l) => !allowedModesSet || allowedModesSet.has(l.mode));
          if (valid) {
            const combined = {
              fromPlaceId: fromPoint.id,
              toPlaceId: toPoint.id,
              totalFareRupiah: legs.reduce((s, l) => s + l.fareRupiah, 0),
              totalMinutes: legs.reduce((s, l) => s + l.minutes, 0),
              transferCount: Math.max(0, legs.length - 1),
              overallQuality: computeOverallQuality(legs),
              legs,
              sourceMode: 'live',
            };
            return {
              journeys: tagParetoStrategies([combined]),
              mode: 'live',
              notice: 'RouteWise.Api v1 + OSRM first/last-mile aktif.',
            };
          }
        } catch {
          // Fall through cleanly to full Pareto preview solver below
        }
      }
    }

    // Pareto-optimal preview solver (supports exact locations + OSRM virtual access legs)
    const previewJourneys = findParetoPreviewJourneys(
      fromPoint.id,
      toPoint.id,
      allowedModesSet,
      extraConnections
    );

    const usedOsrm = extraConnections.some((c) => c.geometry);
    const noticeText = usesExactLocation
      ? usedOsrm
        ? 'Preview Mode + OSRM Live Road Routing untuk first-mile & last-mile.'
        : 'Preview Mode (estimasi jarak jalan untuk first-mile & last-mile).'
      : 'Offline Preview — API lokal tidak aktif, menampilkan simulasi Pareto Jawa–Bali.';

    return {
      journeys: previewJourneys,
      mode: this.mode === 'live' ? 'live' : 'preview',
      notice: noticeText,
    };
  }
}
