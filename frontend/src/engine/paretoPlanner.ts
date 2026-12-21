import { BOARDING_BUFFER_MINUTES } from '../config/transitConfig';
import { PREVIEW_CONNECTIONS } from '../data/previewNetwork';
import type { DataQuality, JourneyLeg, JourneyOption, PlacePoint, TransportMode } from '../types/transit';
import { formatDuration, formatShortRupiah } from '../utils/format';
import { assessLegFareRisk, haversineKm } from './fareModels';

export function computeOverallQuality(legs: JourneyLeg[]): DataQuality {
  if (legs.some((l) => l.fareQuality === 'Unavailable')) return 'Unavailable';
  if (legs.some((l) => l.fareQuality === 'Estimated')) return 'Estimated';
  return 'Verified';
}

function worstQuality(a: DataQuality, b: DataQuality): DataQuality {
  if (a === 'Unavailable' || b === 'Unavailable') return 'Unavailable';
  if (a === 'Estimated' || b === 'Estimated') return 'Estimated';
  return 'Verified';
}

export function computeSignature(legs: JourneyLeg[]): string {
  return legs.map((l) => `${l.fromPlaceId}-${l.mode}-${l.toPlaceId}`).join('|');
}

function consolidateContinuousLegs(
  rawLegs: JourneyLeg[],
  placesById: Map<string, PlacePoint>
): JourneyLeg[] {
  const merged: JourneyLeg[] = [];
  for (const leg of rawLegs) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      prev.fareSystem &&
      leg.fareSystem &&
      prev.fareSystem === leg.fareSystem &&
      prev.mode === leg.mode
    ) {
      const viaId = prev.toPlaceId;
      const viaName = placesById.get(viaId)?.name.split('(')[0].trim() || viaId;
      const viaIds = [...(prev.viaPlaceIds ?? []), viaId];
      const viaNames = [...(prev.viaStopNames ?? []), viaName];
      const systemLabel =
        prev.fareSystem === 'CL_BDG'
          ? 'Commuter Line Bandung Raya'
          : prev.fareSystem === 'KRL_YOG'
            ? 'KRL Jogja–Solo'
            : `${prev.mode} terintegrasi`;
      merged[merged.length - 1] = {
        ...prev,
        toPlaceId: leg.toPlaceId,
        fareRupiah: prev.fareRupiah + leg.fareRupiah,
        minutes: prev.minutes + leg.minutes,
        fareQuality: worstQuality(prev.fareQuality, leg.fareQuality),
        viaPlaceIds: viaIds,
        viaStopNames: viaNames,
        note: `${systemLabel} (via ${viaNames.slice(0, 2).join(', ')})`,
      };
    } else {
      merged.push({ ...leg, viaPlaceIds: leg.viaPlaceIds ?? [], viaStopNames: leg.viaStopNames ?? [] });
    }
  }
  return merged;
}

interface SearchLabel {
  node: string;
  fareSystem: string | null;
  cost: number;
  inVehicleMinutes: number;
  bufferMinutes: number;
  totalMinutes: number;
  transfers: number;
  traveledKm: number;
  visited: Set<string>;
  legs: JourneyLeg[];
}

export function findParetoPreviewRoutes(
  fromId: string,
  toId: string,
  allowedModes: Set<TransportMode>,
  extraConnections: JourneyLeg[],
  placesById: Map<string, PlacePoint>
): JourneyOption[] {
  if (!fromId || !toId || fromId === toId) return [];

  const originPlace = placesById.get(fromId);
  const destPlace = placesById.get(toId);
  const directKm =
    originPlace && destPlace
      ? haversineKm(originPlace.latitude, originPlace.longitude, destPlace.latitude, destPlace.longitude)
      : 0;
  const hasGeoCoords = Boolean(originPlace && destPlace && directKm > 0.01);
  const maxAllowedTotalKm = Math.max(directKm * 1.65, directKm + 75);

  const adj = new Map<string, JourneyLeg[]>();
  const addEdge = (conn: JourneyLeg) => {
    if (!allowedModes.has(conn.mode)) return;
    const list = adj.get(conn.fromPlaceId) ?? [];
    list.push(conn);
    adj.set(conn.fromPlaceId, list);
  };

  for (const c of PREVIEW_CONNECTIONS) addEdge(c);
  for (const c of extraConnections) addEdge(c);

  const settled = new Map<string, SearchLabel[]>();
  const destinationLabels: SearchLabel[] = [];
  const queue: SearchLabel[] = [
    {
      node: fromId,
      fareSystem: null,
      cost: 0,
      inVehicleMinutes: 0,
      bufferMinutes: 0,
      totalMinutes: 0,
      transfers: 0,
      traveledKm: 0,
      visited: new Set([fromId]),
      legs: [],
    },
  ];

  const dominates = (a: SearchLabel, b: SearchLabel) =>
    a.cost <= b.cost &&
    a.totalMinutes <= b.totalMinutes &&
    a.transfers <= b.transfers &&
    (a.cost < b.cost || a.totalMinutes < b.totalMinutes || a.transfers < b.transfers);

  const isDominated = (cand: SearchLabel, list: SearchLabel[]) => list.some((e) => dominates(e, cand));

  let iterations = 0;
  while (queue.length > 0 && iterations < 10000) {
    iterations++;
    queue.sort((a, b) => a.cost / 10000 + a.totalMinutes / 10 - (b.cost / 10000 + b.totalMinutes / 10));
    const current = queue.shift()!;

    const stateKey = `${current.node}|${current.fareSystem ?? ''}`;
    const existing = settled.get(stateKey) ?? [];
    if (isDominated(current, existing)) continue;

    const pruned = existing.filter((e) => !dominates(current, e));
    pruned.push(current);
    settled.set(stateKey, pruned);

    if (current.node === toId) {
      if (!isDominated(current, destinationLabels)) destinationLabels.push(current);
      continue;
    }

    if (current.legs.length >= 8) continue;

    const currPlace = placesById.get(current.node);

    for (const leg of adj.get(current.node) ?? []) {
      if (current.visited.has(leg.toPlaceId)) continue;
      if (leg.fareQuality === 'Unavailable') continue;

      const prevLeg = current.legs[current.legs.length - 1];
      if (prevLeg) {
        const prevAccess = prevLeg.mode === 'Ojek' || prevLeg.mode === 'Walk';
        const nextAccess = leg.mode === 'Ojek' || leg.mode === 'Walk';
        if (prevAccess && nextAccess) continue;
      }

      // Geographic detour ceiling & anti-backtracking guard
      let nextTraveledKm = current.traveledKm;
      if (hasGeoCoords && currPlace && destPlace) {
        const nextPlace = placesById.get(leg.toPlaceId);
        if (nextPlace) {
          const legKm = haversineKm(
            currPlace.latitude,
            currPlace.longitude,
            nextPlace.latitude,
            nextPlace.longitude
          );
          const remCurr = haversineKm(
            currPlace.latitude,
            currPlace.longitude,
            destPlace.latitude,
            destPlace.longitude
          );
          const remNext = haversineKm(
            nextPlace.latitude,
            nextPlace.longitude,
            destPlace.latitude,
            destPlace.longitude
          );

          nextTraveledKm = current.traveledKm + legKm;

          if (directKm >= 35 && nextTraveledKm + remNext > maxAllowedTotalKm) {
            continue;
          }

          if (directKm >= 60 && legKm >= 45) {
            const maxBackwardKm = nextPlace.hubType === 'Airport' ? 75 : 28;
            if (remNext > remCurr + maxBackwardKm) {
              continue;
            }
          }
        }
      }

      const sameSystem =
        Boolean(leg.fareSystem) && current.fareSystem === leg.fareSystem && prevLeg?.mode === leg.mode;

      const appliedFare = sameSystem ? (leg.continuationFareRupiah ?? 0) : leg.fareRupiah;
      const addedBuffer = sameSystem ? 0 : BOARDING_BUFFER_MINUTES[leg.mode];
      const addedTransfer = current.legs.length === 0 || sameSystem ? 0 : 1;

      const nextVisited = new Set(current.visited);
      nextVisited.add(leg.toPlaceId);

      const nextInVeh = current.inVehicleMinutes + leg.minutes;
      const nextBuf = current.bufferMinutes + addedBuffer;

      const next: SearchLabel = {
        node: leg.toPlaceId,
        fareSystem: leg.fareSystem ?? null,
        cost: current.cost + appliedFare,
        inVehicleMinutes: nextInVeh,
        bufferMinutes: nextBuf,
        totalMinutes: nextInVeh + nextBuf,
        transfers: current.transfers + addedTransfer,
        traveledKm: nextTraveledKm,
        visited: nextVisited,
        legs: [
          ...current.legs,
          { ...leg, fareRupiah: appliedFare, boardingBufferMinutes: addedBuffer },
        ],
      };

      const nextKey = `${next.node}|${next.fareSystem ?? ''}`;
      if (!isDominated(next, settled.get(nextKey) ?? []) && !isDominated(next, destinationLabels)) {
        queue.push(next);
      }
    }
  }

  const pareto = destinationLabels.filter(
    (lbl, idx, arr) => !arr.some((o, oIdx) => oIdx !== idx && dominates(o, lbl))
  );

  const uniqueMap = new Map<string, JourneyOption>();
  for (const lbl of pareto) {
    const rawConsolidated = consolidateContinuousLegs(lbl.legs, placesById);
    const legs = rawConsolidated.map((leg) => {
      const risk = assessLegFareRisk(leg.mode, leg.fareRupiah, leg.fareQuality, leg.note);
      return {
        ...leg,
        fareMaxRupiah: risk.maxFareRupiah,
        fareRiskNote: risk.reason,
      };
    });
    const totalMaxFareRupiah = legs.reduce((sum, l) => sum + (l.fareMaxRupiah ?? l.fareRupiah), 0);
    const sig = computeSignature(legs);
    if (!uniqueMap.has(sig)) {
      uniqueMap.set(sig, {
        signature: sig,
        fromPlaceId: fromId,
        toPlaceId: toId,
        totalFareRupiah: lbl.cost,
        totalMaxFareRupiah,
        inVehicleMinutes: lbl.inVehicleMinutes,
        transferBufferMinutes: lbl.bufferMinutes,
        totalMinutes: lbl.totalMinutes,
        transferCount: Math.max(0, legs.length - 1),
        overallQuality: computeOverallQuality(legs),
        strategyTag: 'pareto',
        strategyLabel: 'Alternatif',
        tradeoffNote: null,
        legs,
        sourceMode: 'preview',
      });
    }
  }

  const ordered = Array.from(uniqueMap.values()).sort(
    (a, b) => a.totalFareRupiah - b.totalFareRupiah || a.totalMinutes - b.totalMinutes
  );

  return attachParetoMetadata(ordered).slice(0, 5);
}

export function attachParetoMetadata(journeys: JourneyOption[]): JourneyOption[] {
  if (journeys.length === 0) return [];

  const cheapest = journeys.reduce((a, b) =>
    a.totalFareRupiah < b.totalFareRupiah ||
    (a.totalFareRupiah === b.totalFareRupiah && a.totalMinutes <= b.totalMinutes)
      ? a
      : b
  );
  const fastest = journeys.reduce((a, b) =>
    a.totalMinutes < b.totalMinutes ||
    (a.totalMinutes === b.totalMinutes && a.totalFareRupiah <= b.totalFareRupiah)
      ? a
      : b
  );

  // Only label as "Seimbang" if strictly faster than cheapest (genuinely balancing cost vs speed)
  let balanced: JourneyOption | null = null;
  if (journeys.length >= 3) {
    const minC = cheapest.totalFareRupiah;
    const maxC = Math.max(...journeys.map((j) => j.totalFareRupiah));
    const minT = fastest.totalMinutes;
    const maxT = Math.max(...journeys.map((j) => j.totalMinutes));
    let bestDist = Infinity;
    for (const j of journeys) {
      if (j === cheapest || j === fastest) continue;
      if (j.totalMinutes >= cheapest.totalMinutes) continue;
      const nc = maxC === minC ? 0 : (j.totalFareRupiah - minC) / (maxC - minC);
      const nt = maxT === minT ? 0 : (j.totalMinutes - minT) / (maxT - minT);
      const dist = Math.hypot(nc, nt);
      if (dist < bestDist) {
        bestDist = dist;
        balanced = j;
      }
    }
  }

  const tagged = journeys.map((j): JourneyOption => {
    let strategyTag: JourneyOption['strategyTag'] = 'pareto';
    let strategyLabel = 'Alternatif';
    if (j === cheapest && j === fastest) {
      strategyTag = 'cheapest';
      strategyLabel = 'Optimal';
    } else if (j === cheapest) {
      strategyTag = 'cheapest';
      strategyLabel = 'Termurah';
    } else if (j === fastest) {
      strategyTag = 'fastest';
      strategyLabel = 'Tercepat';
    } else if (j === balanced) {
      strategyTag = 'balanced';
      strategyLabel = 'Seimbang';
    } else if (j.transferCount < cheapest.transferCount) {
      strategyTag = 'pareto';
      strategyLabel = 'Minim Transit';
    }

    let tradeoffNote: string | null = null;
    if (journeys.length >= 2) {
      if (j === cheapest && fastest.totalFareRupiah > j.totalFareRupiah) {
        const saved = fastest.totalFareRupiah - j.totalFareRupiah;
        if (saved >= 5000) tradeoffNote = `Hemat ${formatShortRupiah(saved)}`;
      } else if (j === fastest && cheapest.totalMinutes > j.totalMinutes) {
        const diff = cheapest.totalMinutes - j.totalMinutes;
        if (diff >= 10) tradeoffNote = `${formatDuration(diff)} lebih cepat`;
      } else if (cheapest.totalMinutes - j.totalMinutes >= 15) {
        tradeoffNote = `${formatDuration(cheapest.totalMinutes - j.totalMinutes)} lebih cepat`;
      }
    }

    return { ...j, strategyTag, strategyLabel, tradeoffNote };
  });

  const priority = tagged.filter((j) => j.strategyTag !== 'pareto');
  const others = tagged.filter((j) => j.strategyTag === 'pareto');
  return [...priority, ...others];
}
