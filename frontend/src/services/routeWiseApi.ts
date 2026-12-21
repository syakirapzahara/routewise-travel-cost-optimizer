import { DEFAULT_API_BASE_URL } from '../config/transitConfig';
import { PREVIEW_HUBS } from '../data/previewNetwork';
import { estimateOjekFareRupiah, estimateWalkMinutes, haversineKm } from '../engine/fareModels';
import { computeSignature, findParetoPreviewRoutes } from '../engine/paretoPlanner';
import type { JourneyLeg, JourneyOption, PlacePoint, TransportMode } from '../types/transit';
import { buildCategoryAccessLegs, getRoadMetrics } from './osrmService';

const STORAGE_KEY = 'routewise.apiBaseUrl';
const TIMEOUT_MS = 2500;

export type ConnectionMode = 'checking' | 'live' | 'preview';

export interface SearchJourneysResult {
  journeys: JourneyOption[];
  mode: ConnectionMode;
  notice: string | null;
}

async function fetchJson(url: string, init?: RequestInit): Promise<any> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const res = await fetch(url, {
      ...init,
      headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
      signal: controller.signal,
    });
    if (!res.ok) {
      const err: any = new Error(`HTTP ${res.status}`);
      err.status = res.status;
      throw err;
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function normalizePlace(p: any): PlacePoint {
  const id = String(p.id ?? p.Id);
  return {
    id,
    code: id,
    name: p.name ?? p.Name,
    city: p.city ?? p.City,
    address: p.address ?? p.Address ?? p.city ?? p.City,
    hubType: p.hubType ?? p.HubType ?? 'TrainStation',
    latitude: Number(p.latitude ?? p.Latitude),
    longitude: Number(p.longitude ?? p.Longitude),
    isCustom: false,
  };
}

function normalizeJourney(j: any): JourneyOption {
  const rawLegs: any[] = j.legs ?? j.Legs ?? [];
  const legs: JourneyLeg[] = rawLegs.map((l) => ({
    fromPlaceId: l.fromPlaceId ?? l.FromPlaceId,
    toPlaceId: l.toPlaceId ?? l.ToPlaceId,
    mode: l.mode ?? l.Mode,
    fareRupiah: Number(l.fareRupiah ?? l.FareRupiah ?? 0),
    minutes: Number(l.minutes ?? l.Minutes ?? 0),
    boardingBufferMinutes: Number(l.boardingBufferMinutes ?? l.BoardingBufferMinutes ?? 0),
    fareQuality: l.fareQuality ?? l.FareQuality ?? 'Estimated',
    note: l.note ?? l.Note ?? null,
    geometry: l.geometry ?? l.Geometry ?? null,
    viaPlaceIds: l.viaPlaceIds ?? l.ViaPlaceIds ?? [],
  }));
  const inVeh = Number(j.inVehicleMinutes ?? j.InVehicleMinutes ?? legs.reduce((s, l) => s + l.minutes, 0));
  const buf = Number(j.transferBufferMinutes ?? j.TransferBufferMinutes ?? 0);
  return {
    signature: computeSignature(legs),
    fromPlaceId: j.fromPlaceId ?? j.FromPlaceId,
    toPlaceId: j.toPlaceId ?? j.ToPlaceId,
    totalFareRupiah: Number(j.totalFareRupiah ?? j.TotalFareRupiah),
    inVehicleMinutes: inVeh,
    transferBufferMinutes: buf,
    totalMinutes: Number(j.totalMinutes ?? j.TotalMinutes ?? inVeh + buf),
    transferCount: Number(j.transferCount ?? j.TransferCount),
    overallQuality: j.overallQuality ?? j.OverallQuality ?? 'Estimated',
    strategyTag: j.strategyTag ?? j.StrategyTag ?? 'pareto',
    strategyLabel: j.strategyLabel ?? j.StrategyLabel ?? 'Opsi Rute',
    tradeoffNote: j.tradeoffNote ?? j.TradeoffNote ?? null,
    legs,
    sourceMode: 'live',
  };
}

export class RouteWiseApi {
  baseUrl: string;
  mode: ConnectionMode = 'checking';
  forcePreview = false;
  lastError: string | null = null;

  constructor() {
    this.baseUrl = (localStorage.getItem(STORAGE_KEY) || DEFAULT_API_BASE_URL).replace(/\/+$/, '');
  }

  setBaseUrl(url: string) {
    this.baseUrl = (url || DEFAULT_API_BASE_URL).trim().replace(/\/+$/, '');
    localStorage.setItem(STORAGE_KEY, this.baseUrl);
  }

  async loadHubs(): Promise<{ hubs: PlacePoint[]; mode: ConnectionMode; error?: string }> {
    if (this.forcePreview) {
      this.mode = 'preview';
      this.lastError = null;
      return { hubs: PREVIEW_HUBS, mode: 'preview' };
    }

    try {
      const data = await fetchJson(`${this.baseUrl}/api/places`);
      if (!Array.isArray(data) || data.length === 0) throw new Error('Empty places');
      this.mode = 'live';
      this.lastError = null;
      return { hubs: data.map(normalizePlace), mode: 'live' };
    } catch (err: any) {
      this.mode = 'preview';
      this.lastError = err?.name === 'AbortError' ? 'API lokal tidak merespons' : err?.message || 'Offline';
      return { hubs: PREVIEW_HUBS, mode: 'preview', error: this.lastError ?? undefined };
    }
  }

  async planJourneys(
    origin: PlacePoint,
    destination: PlacePoint,
    allowedModes: Set<TransportMode>,
    hubs: PlacePoint[],
    placesById: Map<string, PlacePoint>
  ): Promise<SearchJourneysResult> {
    if (
      haversineKm(origin.latitude, origin.longitude, destination.latitude, destination.longitude) < 0.08
    ) {
      return {
        journeys: [],
        mode: this.mode,
        notice: 'Titik asal dan tujuan terlalu dekat atau sama. Pilih dua lokasi berbeda.',
      };
    }

    // Try ASP.NET Core v2 POST /api/journeys/plan when Live
    if (this.mode === 'live' && !this.forcePreview) {
      try {
        const body = {
          origin: origin.isCustom
            ? { name: origin.name, address: origin.address, latitude: origin.latitude, longitude: origin.longitude }
            : { placeId: origin.id },
          destination: destination.isCustom
            ? { name: destination.name, address: destination.address, latitude: destination.latitude, longitude: destination.longitude }
            : { placeId: destination.id },
          allowedModes: Array.from(allowedModes),
          maxResults: 5,
        };
        const res = await fetchJson(`${this.baseUrl}/api/journeys/plan`, {
          method: 'POST',
          body: JSON.stringify(body),
        });
        const list: JourneyOption[] = (res.journeys ?? []).map(normalizeJourney);
        return {
          journeys: list,
          mode: 'live',
          notice: null,
        };
      } catch (err: any) {
        this.mode = 'preview';
        this.lastError = err?.message || 'API error';
      }
    }

    // Honest Offline Preview + Live OSRM Road Routing
    const extraConnections: JourneyLeg[] = [];
    if (origin.isCustom) {
      extraConnections.push(...(await buildCategoryAccessLegs(origin, hubs, 'from', 10)));
    }
    if (destination.isCustom) {
      extraConnections.push(...(await buildCategoryAccessLegs(destination, hubs, 'to', 10)));
    }

    const straightKm = haversineKm(
      origin.latitude,
      origin.longitude,
      destination.latitude,
      destination.longitude
    );
    if (straightKm <= 48) {
      const direct = await getRoadMetrics(
        origin.latitude,
        origin.longitude,
        destination.latitude,
        destination.longitude
      );
      if (direct.distanceKm <= 2.2) {
        extraConnections.push({
          fromPlaceId: origin.id,
          toPlaceId: destination.id,
          mode: 'Walk',
          fareRupiah: 0,
          minutes: estimateWalkMinutes(direct.distanceKm),
          boardingBufferMinutes: 0,
          fareQuality: 'Verified',
          note: `Jalan kaki langsung ${direct.distanceKm.toFixed(1)} km`,
          geometry: direct.geometry,
        });
      }
      if (direct.distanceKm <= 65) {
        extraConnections.push({
          fromPlaceId: origin.id,
          toPlaceId: destination.id,
          mode: 'Ojek',
          fareRupiah: estimateOjekFareRupiah(direct.distanceKm),
          minutes: direct.durationMinutes,
          boardingBufferMinutes: 0,
          fareQuality: 'Estimated',
          note: direct.viaOsrm
            ? `Est. GoRide / GrabBike langsung · ${direct.distanceKm.toFixed(1)} km`
            : `Est. GoRide / GrabBike langsung · ~${direct.distanceKm.toFixed(1)} km`,
          geometry: direct.geometry,
        });
      }
    }

    const journeys = findParetoPreviewRoutes(
      origin.id,
      destination.id,
      allowedModes,
      extraConnections,
      placesById
    );

    return {
      journeys,
      mode: 'preview',
      notice: null,
    };
  }
}
