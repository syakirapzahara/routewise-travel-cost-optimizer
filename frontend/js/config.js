/**
 * RouteWise Frontend Configuration
 * Complete Indonesian multimodal taxonomy:
 * Urban Rail/BRT (MRT, KRL, LRT, TransJakarta), Intercity (Whoosh, Train, Shuttle, Bus, Ferry, Flight),
 * and First/Last-Mile (Ojek, Walk).
 */

export const DEFAULT_API_BASE_URL = 'http://localhost:5000';

export const QUICK_CORRIDORS = [
  {
    id: 'binus-unpad',
    label: 'BINUS → UNPAD Jatinangor',
    from: {
      id: 'CUSTOM_FROM',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'BINUS Anggrek, Kemanggisan',
      address: 'Jl. Kebon Jeruk Raya No. 27, Jakarta Barat',
      city: 'Jakarta Barat',
      latitude: -6.2019,
      longitude: 106.7815,
      isCustom: true,
    },
    to: {
      id: 'CUSTOM_TO',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'UNPAD Jatinangor',
      address: 'Jl. Raya Bandung–Sumedang KM 21, Jatinangor',
      city: 'Sumedang',
      latitude: -6.9261,
      longitude: 107.7747,
      isCustom: true,
    },
  },
  {
    id: 'binus-ubud',
    label: 'BINUS → Ubud',
    from: {
      id: 'CUSTOM_FROM',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'BINUS Anggrek, Kemanggisan',
      address: 'Jl. Kebon Jeruk Raya No. 27, Jakarta Barat',
      city: 'Jakarta Barat',
      latitude: -6.2019,
      longitude: 106.7815,
      isCustom: true,
    },
    to: {
      id: 'CUSTOM_TO',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Ubud Center, Gianyar',
      address: 'Jl. Raya Ubud, Gianyar, Bali',
      city: 'Bali',
      latitude: -8.5069,
      longitude: 115.2625,
      isCustom: true,
    },
  },
  {
    id: 'binus-malioboro',
    label: 'BINUS → Malioboro',
    from: {
      id: 'CUSTOM_FROM',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'BINUS Anggrek, Kemanggisan',
      address: 'Jl. Kebon Jeruk Raya No. 27, Jakarta Barat',
      city: 'Jakarta Barat',
      latitude: -6.2019,
      longitude: 106.7815,
      isCustom: true,
    },
    to: {
      id: 'CUSTOM_TO',
      code: 'PIN',
      hubType: 'ExactLocation',
      name: 'Jl. Malioboro',
      address: 'Sosromenduran, Gedong Tengen, Yogyakarta',
      city: 'Yogyakarta',
      latitude: -7.7926,
      longitude: 110.3658,
      isCustom: true,
    },
  },
  {
    id: 'senayan-cgk',
    label: 'Blok M → Bandara CGK',
    from: {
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
    toHubId: 'CGK',
  },
];

export const HUB_TYPE_LABELS = {
  ExactLocation: 'Lokasi Eksak',
  ShuttlePool: 'Pool Shuttle',
  BusTerminal: 'Terminal Bus',
  TrainStation: 'Stasiun KAI',
  HighSpeedRail: 'Stasiun Whoosh',
  MrtStation: 'Stasiun MRT',
  KrlStation: 'Stasiun KRL',
  LrtStation: 'Stasiun LRT',
  TransJakartaStop: 'Halte TransJakarta',
  Airport: 'Bandara',
  FerryPort: 'Pelabuhan Feri',
};

const ICON_RAIL = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="16" height="15" rx="2"/><path d="M4 11h16"/><path d="M12 3v8"/><path d="m8 18-2 3"/><path d="m16 18 2 3"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/></svg>`;
const ICON_BUS = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v11a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6Z"/><path d="M4 11h16"/><path d="M7 18v2"/><path d="M17 18v2"/><circle cx="8" cy="14.5" r="1"/><circle cx="16" cy="14.5" r="1"/></svg>`;
const ICON_SHUTTLE = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11V7a2 2 0 0 1 2-2h10l5 4v6a1 1 0 0 1-1 1h-1"/><path d="M3 11h17"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/><path d="M9 17h6"/><path d="M3 11v6h2"/></svg>`;
const ICON_FERRY = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M2 20c2-1 4-1 6 0s4 1 6 0 4-1 6 0"/><path d="M4 16 3 11l9-3 9 3-1 5"/><path d="M12 8V4h4v3"/></svg>`;
const ICON_FLIGHT = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M17.8 19.2 16 11l3.5-3.5C21 6 21.5 4 21 3c-1-.5-3 0-4.5 1.5L13 8 4.8 6.2c-.5-.1-.9.1-1.1.5l-.3.5c-.2.5-.1 1 .3 1.3L9 12l-2 3H4l-1 1 3 2 2 3 1-1v-3l3-2 3.5 5.3c.3.4.8.5 1.3.3l.5-.2c.4-.3.6-.7.5-1.2Z"/></svg>`;
const ICON_OJEK = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="17.5" r="3"/><circle cx="18.5" cy="17.5" r="3"/><path d="M8.5 17.5h5l3-7h-4l-2-3H8"/><path d="M16.5 10.5 15 6h2"/></svg>`;
const ICON_WALK = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><circle cx="13" cy="4.5" r="1.5"/><path d="m10 20 2-6 3 2v4"/><path d="m9 11 3-3 3 2 2-1"/><path d="m12 14-3 3"/></svg>`;

export const MODE_META = {
  // Intercity modes
  Shuttle: {
    key: 'Shuttle',
    group: 'Shuttle',
    label: 'Shuttle',
    color: '#0f766e',
    bg: '#e6f5f3',
    dashArray: null,
    curved: false,
    weight: 3.8,
    iconSvg: ICON_SHUTTLE,
  },
  Train: {
    key: 'Train',
    group: 'Train',
    label: 'Kereta KAI',
    color: '#c2542d',
    bg: '#fdf0eb',
    dashArray: null,
    curved: false,
    weight: 4,
    iconSvg: ICON_RAIL,
  },
  Whoosh: {
    key: 'Whoosh',
    group: 'Train',
    label: 'Whoosh',
    color: '#b4233b',
    bg: '#fdecef',
    dashArray: null,
    curved: false,
    weight: 4.4,
    iconSvg: ICON_RAIL,
  },
  Bus: {
    key: 'Bus',
    group: 'Bus',
    label: 'Bus AKAP',
    color: '#2563a6',
    bg: '#ebf3fc',
    dashArray: null,
    curved: false,
    weight: 3.6,
    iconSvg: ICON_BUS,
  },
  Ferry: {
    key: 'Ferry',
    group: 'Ferry',
    label: 'Feri',
    color: '#0d8080',
    bg: '#e4f5f5',
    dashArray: '7, 6',
    curved: false,
    weight: 3.6,
    iconSvg: ICON_FERRY,
  },
  Flight: {
    key: 'Flight',
    group: 'Flight',
    label: 'Pesawat',
    color: '#4f46a5',
    bg: '#efeffb',
    dashArray: '3, 6',
    curved: true,
    weight: 3.4,
    iconSvg: ICON_FLIGHT,
  },
  // Urban transit modes (MRT / KRL / LRT / TransJakarta)
  MRT: {
    key: 'MRT',
    group: 'UrbanTransit',
    label: 'MRT',
    color: '#1b6ca8',
    bg: '#e7f2fb',
    dashArray: null,
    curved: false,
    weight: 3.8,
    iconSvg: ICON_RAIL,
  },
  KRL: {
    key: 'KRL',
    group: 'UrbanTransit',
    label: 'KRL',
    color: '#b83232',
    bg: '#fcebeb',
    dashArray: null,
    curved: false,
    weight: 3.6,
    iconSvg: ICON_RAIL,
  },
  LRT: {
    key: 'LRT',
    group: 'UrbanTransit',
    label: 'LRT',
    color: '#9a3b6a',
    bg: '#f8ebf2',
    dashArray: null,
    curved: false,
    weight: 3.6,
    iconSvg: ICON_RAIL,
  },
  TransJakarta: {
    key: 'TransJakarta',
    group: 'UrbanTransit',
    label: 'TransJakarta',
    color: '#1d4f91',
    bg: '#e8eff9',
    dashArray: null,
    curved: false,
    weight: 3.4,
    iconSvg: ICON_BUS,
  },
  // First-mile / Last-mile
  Ojek: {
    key: 'Ojek',
    group: 'Ojek',
    label: 'Ojek',
    color: '#1f7a53',
    bg: '#e7f5ee',
    dashArray: '5, 4',
    curved: false,
    weight: 3.2,
    iconSvg: ICON_OJEK,
  },
  Walk: {
    key: 'Walk',
    group: 'Walk',
    label: 'Jalan',
    color: '#52606d',
    bg: '#eef1f5',
    dashArray: '2, 5',
    curved: false,
    weight: 3,
    iconSvg: ICON_WALK,
  },
};

/**
 * Compact filter chip groups so the planner stays clean and uncluttered while
 * controlling all 12 underlying transport modes.
 */
export const FILTER_GROUPS = [
  { id: 'Shuttle', label: 'Shuttle', color: '#0f766e', modes: ['Shuttle'] },
  { id: 'Train', label: 'Kereta / Whoosh', color: '#c2542d', modes: ['Train', 'Whoosh'] },
  { id: 'UrbanTransit', label: 'MRT / KRL / TJ', color: '#1b6ca8', modes: ['MRT', 'KRL', 'LRT', 'TransJakarta'] },
  { id: 'Bus', label: 'Bus', color: '#2563a6', modes: ['Bus'] },
  { id: 'Ferry', label: 'Feri', color: '#0d8080', modes: ['Ferry'] },
  { id: 'Flight', label: 'Pesawat', color: '#4f46a5', modes: ['Flight'] },
  { id: 'Ojek', label: 'Ojek', color: '#1f7a53', modes: ['Ojek'] },
  { id: 'Walk', label: 'Jalan', color: '#52606d', modes: ['Walk'] },
];

export const DATA_QUALITY_META = {
  Verified: {
    label: 'Verified',
    shortDesc: 'Tarif resmi tetap (MRT/KRL/TransJakarta/Whoosh/KAI PSO atau Jalan Rp 0).',
    dotSvg: `<svg width="9" height="9" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="5" fill="currentColor"/><path d="M3.6 6.1 5.2 7.7 8.5 4.4" stroke="#fff" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  },
  Estimated: {
    label: 'Estimated',
    shortDesc: 'Estimasi berbasis jarak jalan riil OSRM + tarif referensi resmi.',
    dotSvg: `<svg width="9" height="9" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4.5" stroke="currentColor" stroke-width="1.5"/><path d="M3.5 6.2c.8-.9 1.6-.9 2.5 0s1.7.9 2.5 0" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>`,
  },
  Unavailable: {
    label: 'Unavailable',
    shortDesc: 'Sumber harga belum tersedia; tidak dihitung sebagai harga pasti.',
    dotSvg: `<svg width="9" height="9" viewBox="0 0 12 12" fill="none"><circle cx="6" cy="6" r="4.5" stroke="currentColor" stroke-width="1.5"/><path d="M4 6h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>`,
  },
};

export function formatRupiah(amount) {
  if (amount === null || amount === undefined || Number.isNaN(Number(amount))) {
    return 'N/A';
  }
  return 'Rp ' + Math.round(Number(amount)).toLocaleString('id-ID');
}

export function formatDuration(totalMinutes) {
  const mins = Math.round(Number(totalMinutes) || 0);
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m === 0 ? `${h}j` : `${h}j ${m}m`;
}

export function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a));
}
