import type { DataQuality, TransportMode } from '../types/transit';

export function haversineKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}

/**
 * Realistic consumer GoRide / GrabBike fare estimate (IDR) including app/platform fee:
 * - <= 3 km: Rp 14.000
 * - 3–12 km: + Rp 3.200 / km
 * - > 12 km: + Rp 3.500 / km
 * Rounded to nearest Rp 1.000.
 */
export function estimateOjekFareRupiah(distanceKm: number): number {
  let raw: number;
  if (distanceKm <= 3) {
    raw = 14_000;
  } else if (distanceKm <= 12) {
    raw = 14_000 + (distanceKm - 3) * 3_200;
  } else {
    raw = 14_000 + 9 * 3_200 + (distanceKm - 12) * 3_500;
  }
  return Math.max(14_000, Math.round(raw / 1_000) * 1_000);
}

export function calibrateUrbanOjekMinutes(
  distanceKm: number,
  osrmFreeFlowMinutes: number | null
): number {
  const urbanSpeedMins = (distanceKm / 25) * 60;
  const scaledOsrm = osrmFreeFlowMinutes ? osrmFreeFlowMinutes * 1.9 : urbanSpeedMins;
  return Math.max(6, Math.round(Math.max(urbanSpeedMins, scaledOsrm) + 3));
}

export function estimateWalkMinutes(distanceKm: number): number {
  return Math.max(3, Math.round(distanceKm * 13));
}

function roundUp(value: number, step: number): number {
  return Math.ceil(value / step) * step;
}

export interface FareRiskAssessment {
  maxFareRupiah: number;
  isFixed: boolean;
  reason: string;
}

/**
 * Honest worst-case / peak-season upper bound (IDR) per leg so users are never
 * misled by optimistic base prices during rain surges, peak hours, or high-demand tiers.
 */
export function assessLegFareRisk(
  mode: TransportMode,
  baseFareRupiah: number,
  quality: DataQuality,
  note?: string | null
): FareRiskAssessment {
  if (baseFareRupiah <= 0) {
    return { maxFareRupiah: 0, isFixed: true, reason: 'Gratis' };
  }

  const lower = (note ?? '').toLowerCase();

  if (
    mode === 'Walk' ||
    mode === 'TransJakarta' ||
    mode === 'MRT' ||
    mode === 'KRL' ||
    mode === 'LRT' ||
    mode === 'Ferry'
  ) {
    return { maxFareRupiah: baseFareRupiah, isFixed: true, reason: 'Tarif tetap resmi' };
  }

  if (mode === 'Train') {
    if (lower.includes('pso')) {
      return {
        maxFareRupiah: baseFareRupiah,
        isFixed: true,
        reason: 'Tarif PSO tetap (kuota cepat habis saat libur)',
      };
    }
    if (lower.includes('ka bandara') || lower.includes('commuter')) {
      return { maxFareRupiah: baseFareRupiah, isFixed: true, reason: 'Tarif tetap resmi' };
    }
    return {
      maxFareRupiah: roundUp(baseFareRupiah * 1.4, 5_000),
      isFixed: false,
      reason: 'Harga subkelas KAI bisa naik saat akhir pekan/mendadak',
    };
  }

  if (mode === 'Whoosh') {
    return {
      maxFareRupiah: roundUp(baseFareRupiah * 1.35, 5_000),
      isFixed: false,
      reason: 'Tarif dinamis KCIC sesuai jam & hari keberangkatan',
    };
  }

  if (mode === 'Bus') {
    if (quality === 'Verified' && baseFareRupiah <= 25_000) {
      return { maxFareRupiah: baseFareRupiah, isFixed: true, reason: 'Tarif tetap resmi' };
    }
    return {
      maxFareRupiah: roundUp(baseFareRupiah * 1.3, 5_000),
      isFixed: false,
      reason: 'Tarif bus/angkot bisa naik saat akhir pekan/musim ramai',
    };
  }

  if (mode === 'Shuttle') {
    return {
      maxFareRupiah: roundUp(baseFareRupiah * 1.25, 5_000),
      isFixed: false,
      reason: 'Tarif shuttle dapat lebih tinggi di jam favorit/akhir pekan',
    };
  }

  if (mode === 'Ojek') {
    return {
      maxFareRupiah: roundUp(baseFareRupiah * 1.55, 1_000),
      isFixed: false,
      reason: 'Bisa melonjak saat hujan, macet, atau jam sibuk (surge)',
    };
  }

  if (mode === 'Flight') {
    return {
      maxFareRupiah: roundUp(baseFareRupiah * 1.65, 10_000),
      isFixed: false,
      reason: 'Tiket pesawat sangat fluktuatif (belum termasuk bagasi/high season)',
    };
  }

  return { maxFareRupiah: baseFareRupiah, isFixed: true, reason: 'Tarif referensi' };
}
