import type { DataQuality, HubType, PlacePoint, TransportMode } from '../types/transit';

export const DEFAULT_API_BASE_URL = 'http://localhost:5000';

export interface PopularCorridor {
  id: string;
  title: string;
  subtitle: string;
  origin: PlacePoint;
  destination: PlacePoint;
}

/**
 * Shown ONLY on the clean welcome/empty state before the user searches
 * (similar to Rome2Rio / Google Flights popular destinations — never bolted into the header).
 */
export const POPULAR_ROUTES: PopularCorridor[] = [
  {
    id: 'jkt-bdg',
    title: 'Jakarta → Bandung',
    subtitle: 'Whoosh · Shuttle · Kereta · Bus',
    origin: {
      id: 'CUSTOM_FROM',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Bundaran HI, Jakarta Pusat',
      address: 'Jl. M.H. Thamrin, Menteng, Jakarta Pusat',
      city: 'Jakarta Pusat',
      latitude: -6.1950,
      longitude: 106.8230,
      isCustom: true,
    },
    destination: {
      id: 'CUSTOM_TO',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Gedung Sate, Bandung',
      address: 'Jl. Diponegoro No. 22, Citarum, Bandung',
      city: 'Bandung',
      latitude: -6.9025,
      longitude: 107.6188,
      isCustom: true,
    },
  },
  {
    id: 'jkt-bali',
    title: 'Jakarta → Bali',
    subtitle: 'Kereta + Feri + Bus · Pesawat',
    origin: {
      id: 'CUSTOM_FROM',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Monumen Nasional (Monas)',
      address: 'Gambir, Jakarta Pusat',
      city: 'Jakarta Pusat',
      latitude: -6.1754,
      longitude: 106.8272,
      isCustom: true,
    },
    destination: {
      id: 'CUSTOM_TO',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Pantai Kuta, Badung',
      address: 'Kuta, Kabupaten Badung, Bali',
      city: 'Bali',
      latitude: -8.7185,
      longitude: 115.1686,
      isCustom: true,
    },
  },
  {
    id: 'jkt-yog',
    title: 'Jakarta → Yogyakarta',
    subtitle: 'Kereta KAI · Bus AKAP',
    origin: {
      id: 'CUSTOM_FROM',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Senayan, Jakarta Selatan',
      address: 'Jl. Jend. Sudirman, Senayan, Jakarta Selatan',
      city: 'Jakarta Selatan',
      latitude: -6.2267,
      longitude: 106.8025,
      isCustom: true,
    },
    destination: {
      id: 'CUSTOM_TO',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Jalan Malioboro',
      address: 'Suryatmajan, Danurejan, Yogyakarta',
      city: 'Yogyakarta',
      latitude: -7.7926,
      longitude: 110.3658,
      isCustom: true,
    },
  },
  {
    id: 'jkt-cgk',
    title: 'Jakarta Selatan → Bandara CGK',
    subtitle: 'MRT + KA Bandara · Ojek Online',
    origin: {
      id: 'CUSTOM_FROM',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Blok M Square, Kebayoran Baru',
      address: 'Jl. Melawai V, Jakarta Selatan',
      city: 'Jakarta Selatan',
      latitude: -6.2442,
      longitude: 106.8006,
      isCustom: true,
    },
    destination: {
      id: 'CGK',
      code: 'CGK',
      hubType: 'Airport',
      name: 'Bandara Soekarno-Hatta (CGK)',
      address: 'Pajang, Benda, Tangerang',
      city: 'Tangerang',
      latitude: -6.1256,
      longitude: 106.6559,
      isCustom: false,
    },
  },
];

export const HUB_TYPE_LABELS: Record<HubType, string> = {
  ExactLocation: 'Lokasi',
  ShuttlePool: 'Pool Shuttle',
  BusTerminal: 'Terminal Bus',
  TrainStation: 'Stasiun KAI',
  HighSpeedRail: 'Stasiun Whoosh',
  MrtStation: 'Stasiun MRT',
  KrlStation: 'Stasiun KRL',
  LrtStation: 'Stasiun LRT',
  TransJakartaStop: 'Halte TJ',
  Airport: 'Bandara',
  FerryPort: 'Pelabuhan',
};

export const BOARDING_BUFFER_MINUTES: Record<TransportMode, number> = {
  Walk: 0,
  Ojek: 4,
  MRT: 5,
  LRT: 6,
  TransJakarta: 6,
  KRL: 7,
  Shuttle: 15,
  Bus: 15,
  Train: 20,
  Whoosh: 20,
  Ferry: 25,
  Flight: 75,
};

export interface ModeStyle {
  label: string;
  color: string;
  bg: string;
  dashArray: string | null;
  curved: boolean;
  weight: number;
}

export const MODE_STYLES: Record<TransportMode, ModeStyle> = {
  Shuttle: { label: 'Shuttle', color: '#0d726b', bg: '#e6f4f2', dashArray: null, curved: false, weight: 3.6 },
  Train: { label: 'Kereta KAI', color: '#c4512b', bg: '#fdf0eb', dashArray: null, curved: false, weight: 3.8 },
  Whoosh: { label: 'Whoosh', color: '#b0243d', bg: '#fdecef', dashArray: null, curved: false, weight: 4.1 },
  Bus: { label: 'Bus AKAP', color: '#2560a3', bg: '#eaf2fc', dashArray: null, curved: false, weight: 3.4 },
  Ferry: { label: 'Feri', color: '#0e7c86', bg: '#e5f5f7', dashArray: '7, 6', curved: false, weight: 3.4 },
  Flight: { label: 'Pesawat', color: '#4e46a3', bg: '#efeffb', dashArray: '3, 6', curved: true, weight: 3.2 },
  MRT: { label: 'MRT', color: '#1968a6', bg: '#e7f2fb', dashArray: null, curved: false, weight: 3.6 },
  KRL: { label: 'KRL', color: '#b73232', bg: '#fcebeb', dashArray: null, curved: false, weight: 3.4 },
  LRT: { label: 'LRT', color: '#963b6b', bg: '#f8ebf2', dashArray: null, curved: false, weight: 3.4 },
  TransJakarta: { label: 'TransJakarta', color: '#1b4f91', bg: '#e8eff9', dashArray: null, curved: false, weight: 3.2 },
  Ojek: { label: 'Ojek Online', color: '#1d7851', bg: '#e7f5ee', dashArray: '5, 4', curved: false, weight: 3.0 },
  Walk: { label: 'Jalan', color: '#52606d', bg: '#eef1f5', dashArray: '2, 5', curved: false, weight: 2.8 },
};

export interface FilterGroup {
  id: string;
  label: string;
  color: string;
  modes: TransportMode[];
}

export const FILTER_GROUPS: FilterGroup[] = [
  { id: 'Shuttle', label: 'Shuttle', color: '#0d726b', modes: ['Shuttle'] },
  { id: 'Train', label: 'Kereta / Whoosh', color: '#c4512b', modes: ['Train', 'Whoosh'] },
  { id: 'UrbanTransit', label: 'MRT / KRL / TJ', color: '#1968a6', modes: ['MRT', 'KRL', 'LRT', 'TransJakarta'] },
  { id: 'Bus', label: 'Bus', color: '#2560a3', modes: ['Bus'] },
  { id: 'Ferry', label: 'Feri', color: '#0e7c86', modes: ['Ferry'] },
  { id: 'Flight', label: 'Pesawat', color: '#4e46a3', modes: ['Flight'] },
  { id: 'Ojek', label: 'Ojek Online', color: '#1d7851', modes: ['Ojek'] },
  { id: 'Walk', label: 'Jalan', color: '#52606d', modes: ['Walk'] },
];

export const DATA_QUALITY_INFO: Record<DataQuality, { label: string; desc: string }> = {
  Verified: {
    label: 'Verified',
    desc: 'Tarif resmi tetap (MRT, KRL, TransJakarta Rp 3.500 terintegrasi, Whoosh, KAI PSO, atau Jalan Rp 0).',
  },
  Estimated: {
    label: 'Estimated',
    desc: 'Estimasi jarak jalan riil OSRM dengan model tarif GoRide / GrabBike (termasuk biaya aplikasi) & referensi operator.',
  },
  Unavailable: {
    label: 'Unavailable',
    desc: 'Sumber harga belum tersedia; ditampilkan secara transparan tanpa diklaim sebagai harga pasti.',
  },
};
