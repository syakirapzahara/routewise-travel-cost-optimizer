export type HubType =
  | 'ExactLocation'
  | 'ShuttlePool'
  | 'BusTerminal'
  | 'TrainStation'
  | 'HighSpeedRail'
  | 'MrtStation'
  | 'KrlStation'
  | 'LrtStation'
  | 'TransJakartaStop'
  | 'Airport'
  | 'FerryPort';

export type TransportMode =
  | 'Walk'
  | 'Ojek'
  | 'TransJakarta'
  | 'MRT'
  | 'KRL'
  | 'LRT'
  | 'Shuttle'
  | 'Bus'
  | 'Train'
  | 'Whoosh'
  | 'Ferry'
  | 'Flight';

export type DataQuality = 'Verified' | 'Estimated' | 'Unavailable';

export type SortCriterion = 'fare' | 'time' | 'transfers';

export interface PlacePoint {
  id: string;
  code: string;
  name: string;
  city: string;
  address?: string;
  hubType: HubType;
  latitude: number;
  longitude: number;
  isCustom: boolean;
  badge?: string;
}

export interface JourneyLeg {
  fromPlaceId: string;
  toPlaceId: string;
  mode: TransportMode;
  fareRupiah: number;
  fareMaxRupiah?: number;
  fareRiskNote?: string;
  minutes: number;
  boardingBufferMinutes: number;
  fareQuality: DataQuality;
  note?: string | null;
  fareSystem?: string | null;
  continuationFareRupiah?: number;
  geometry?: [number, number][] | null;
  viaPlaceIds?: string[];
  viaStopNames?: string[];
}

export interface JourneyOption {
  signature: string;
  fromPlaceId: string;
  toPlaceId: string;
  totalFareRupiah: number;
  totalMaxFareRupiah: number;
  inVehicleMinutes: number;
  transferBufferMinutes: number;
  totalMinutes: number;
  transferCount: number;
  overallQuality: DataQuality;
  strategyTag: 'cheapest' | 'fastest' | 'balanced' | 'pareto';
  strategyLabel: string;
  tradeoffNote?: string | null;
  legs: JourneyLeg[];
  sourceMode: 'live' | 'preview';
}
