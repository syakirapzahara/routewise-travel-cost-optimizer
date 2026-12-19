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
