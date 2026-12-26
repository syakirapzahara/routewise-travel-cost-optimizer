import { PREVIEW_HUBS } from '../data/previewNetwork';
import {
  assessLegFareRisk,
  canConnectByLand,
  estimateOjekFareRupiah,
  estimateWalkMinutes,
  haversineKm,
  isWalkable,
} from '../engine/fareModels';
import { computeSignature, findParetoPreviewRoutes } from '../engine/paretoPlanner';
import type { JourneyLeg, JourneyOption, PlacePoint, TransportMode } from '../types/transit';
import { buildInstantAccessLegs, getFastRoadEstimate, refineJourneysWithOsrm } from './osrmService';

const ENV_API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim().replace(/\/+$/, '') || '';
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
    hubType: p.hubType ?? p.HubType ?? 'ExactLocation',
    latitude: Number(p.latitude ?? p.Latitude),
    longitude: Number(p.longitude ?? p.Longitude),
    isCustom: false,
  };
}

function normalizeJourney(j: any): JourneyOption {
  const rawLegs: any[] = j.legs ?? j.Legs ?? [];
  const legs: JourneyLeg[] = rawLegs.map((l) => {
    const mode = (l.mode ?? l.Mode) as TransportMode;
    const fareRupiah = Number(l.fareRupiah ?? l.FareRupiah ?? 0);
    const fareQuality = l.fareQuality ?? l.FareQuality ?? 'Estimated';
    const note = l.note ?? l.Note ?? null;
    const risk = assessLegFareRisk(mode, fareRupiah, fareQuality, note);
    const apiMax = l.fareMaxRupiah ?? l.FareMaxRupiah;
    return {
      fromPlaceId: l.fromPlaceId ?? l.FromPlaceId,
      toPlaceId: l.toPlaceId ?? l.ToPlaceId,
      mode,
      fareRupiah,
      fareMaxRupiah: apiMax !== undefined && apiMax !== null ? Number(apiMax) : risk.maxFareRupiah,
      fareRiskNote: risk.reason,
      minutes: Number(l.minutes ?? l.Minutes ?? 0),
      boardingBufferMinutes: Number(l.boardingBufferMinutes ?? l.BoardingBufferMinutes ?? 0),
      fareQuality,
      note,
      geometry: l.geometry ?? l.Geometry ?? null,
      viaPlaceIds: l.viaPlaceIds ?? l.ViaPlaceIds ?? [],
    };
  });
  const inVeh = Number(j.inVehicleMinutes ?? j.InVehicleMinutes ?? legs.reduce((s, l) => s + l.minutes, 0));
  const buf = Number(j.transferBufferMinutes ?? j.TransferBufferMinutes ?? 0);
  const totalFareRupiah = Number(j.totalFareRupiah ?? j.TotalFareRupiah);
  const computedMax = legs.reduce((s, l) => s + (l.fareMaxRupiah ?? l.fareRupiah), 0);
  const apiTotalMax = j.totalMaxFareRupiah ?? j.TotalMaxFareRupiah;
  return {
    signature: computeSignature(legs),
    fromPlaceId: j.fromPlaceId ?? j.FromPlaceId,
    toPlaceId: j.toPlaceId ?? j.ToPlaceId,
    totalFareRupiah,
    totalMaxFareRupiah: apiTotalMax !== undefined && apiTotalMax !== null ? Number(apiTotalMax) : computedMax,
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
  readonly baseUrl: string = ENV_API_BASE;
  mode: ConnectionMode = ENV_API_BASE ? 'checking' : 'preview';

  async loadHubs(): Promise<{ hubs: PlacePoint[]; mode: ConnectionMode }> {
    if (!this.baseUrl) {
      this.mode = 'preview';
      return { hubs: PREVIEW_HUBS, mode: 'preview' };
    }

    try {
      const data = await fetchJson(`${this.baseUrl}/api/places`);
      if (!Array.isArray(data) || data.length === 0) throw new Error('Empty places');
      this.mode = 'live';
      return { hubs: data.map(normalizePlace), mode: 'live' };
    } catch {
      this.mode = 'preview';
      return { hubs: PREVIEW_HUBS, mode: 'preview' };
    }
  }

  /**
   * Two-phase instant planning:
   * - Returns routes immediately (< 15ms) with zero network blocking.
   * - Calls `onRefined` asynchronously once live OSRM street geometries arrive for the displayed legs.
   */
  async planJourneys(
    origin: PlacePoint,
    destination: PlacePoint,
    allowedModes: Set<TransportMode>,
    hubs: PlacePoint[],
    placesById: Map<string, PlacePoint>,
    onRefined?: (refined: JourneyOption[]) => void,
    signal?: AbortSignal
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

    if (this.mode === 'live' && this.baseUrl) {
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
        if (onRefined && list.length > 0 && !signal?.aborted) {
          refineJourneysWithOsrm(list, placesById, allowedModes, signal).then((refined) => {
            if (refined && !signal?.aborted) {
              onRefined(refined);
            }
          });
        }
        return {
          journeys: list,
          mode: 'live',
          notice: null,
        };
      } catch {
        this.mode = 'preview';
      }
    }

    // Phase 1: Instant synchronous Pareto routes (zero waiting for 20+ OSRM calls!)
    const extraConnections: JourneyLeg[] = [];
    if (origin.isCustom) {
      extraConnections.push(...buildInstantAccessLegs(origin, hubs, 'from', 10));
    }
    if (destination.isCustom) {
      extraConnections.push(...buildInstantAccessLegs(destination, hubs, 'to', 10));
    }

    const straightKm = haversineKm(
      origin.latitude,
      origin.longitude,
      destination.latitude,
      destination.longitude
    );
    if (
      straightKm <= 48 &&
      canConnectByLand(origin.latitude, origin.longitude, destination.latitude, destination.longitude)
    ) {
      const direct = getFastRoadEstimate(
        origin.latitude,
        origin.longitude,
        destination.latitude,
        destination.longitude
      );
      if (!direct.crossesWater) {
        if (isWalkable(direct.distanceKm)) {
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
              ? `GoRide / GrabBike langsung · ${direct.distanceKm.toFixed(1)} km`
              : `GoRide / GrabBike langsung · ~${direct.distanceKm.toFixed(1)} km`,
            geometry: direct.geometry,
          });
        }
      }
    }

    const journeys = findParetoPreviewRoutes(
      origin.id,
      destination.id,
      allowedModes,
      extraConnections,
      placesById
    );

    // Phase 2: Progressively refine ONLY displayed access legs with live OSRM road geometry in background
    if (onRefined && journeys.length > 0 && !signal?.aborted) {
      refineJourneysWithOsrm(journeys, placesById, allowedModes, signal).then((refined) => {
        if (refined && !signal?.aborted) {
          onRefined(refined);
        }
      });
    }

    const notice =
      journeys.length === 0
        ? 'Rute darat/penyeberangan belum tersedia untuk lokasi ini. Cakupan aktif RouteWise saat ini meliputi Jawa, Bali, Karimunjawa, Nusa Penida, Lombok, dan Lampung (Selat Sunda).'
        : null;

    return {
      journeys,
      mode: 'preview',
      notice,
    };
  }
}
