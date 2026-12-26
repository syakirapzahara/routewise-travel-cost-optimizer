import type { PlacePoint, TransportMode } from '../types/transit';

type LatLng = [number, number];

// Real Indonesian station/city waypoints along PT KAI rail corridors, KCIC Whoosh,
// Jabodetabek urban rail, coastal highways, and open-water ferry sea lanes.
const WP = {
  // Jabodetabek & Banten
  BEKASI: [-6.2361, 106.9994] as LatLng,
  CIKARANG: [-6.2554, 107.1453] as LatLng,
  KARAWANG: [-6.3054, 107.3005] as LatLng,
  CIKAMPEK: [-6.4063, 107.4584] as LatLng,
  TANGERANG: [-6.1783, 106.6319] as LatLng,
  BALARAJA: [-6.2044, 106.4648] as LatLng,
  SERANG: [-6.1149, 106.1542] as LatLng,
  CILEGON: [-6.0174, 106.0538] as LatLng,
  TANAH_ABANG: [-6.1857, 106.8109] as LatLng,
  DURI: [-6.1554, 106.8014] as LatLng,
  BATUCEPER: [-6.1722, 106.6656] as LatLng,
  KAMPUNG_BANDAN: [-6.1328, 106.8286] as LatLng,
  MANGGARAI: [-6.2099, 106.8503] as LatLng,
  PASAR_MINGGU: [-6.2845, 106.8445] as LatLng,
  PANCORAN: [-6.2423, 106.8390] as LatLng,
  CAWANG_LRT: [-6.2456, 106.8712] as LatLng,

  // West Java (Parahyangan, Pantura & South)
  PURWAKARTA: [-6.5530, 107.4465] as LatLng,
  PADALARANG: [-6.8427, 107.4976] as LatLng,
  CIMAHI: [-6.8856, 107.5364] as LatLng,
  HAURGEULIS: [-6.4628, 107.9438] as LatLng,
  JATIBARANG: [-6.4730, 108.3057] as LatLng,
  CIREBON: [-6.7056, 108.5554] as LatLng,
  CICALENGKA: [-6.9879, 107.8398] as LatLng,
  CIBATU: [-7.0987, 107.9776] as LatLng,
  TASIKMALAYA: [-7.3227, 108.2242] as LatLng,
  BANJAR: [-7.3765, 108.5422] as LatLng,

  // Central Java & DIY (Pantura, Central & South)
  BREBES: [-6.8712, 109.0431] as LatLng,
  TEGAL: [-6.8675, 109.1426] as LatLng,
  PEMALANG: [-6.8904, 109.3818] as LatLng,
  PEKALONGAN: [-6.8899, 109.6644] as LatLng,
  BATANG: [-6.9061, 109.7313] as LatLng,
  WELERI: [-6.9708, 110.0685] as LatLng,
  KALIWUNGU: [-6.9602, 110.2547] as LatLng,
  SEMARANG: [-6.9643, 110.4278] as LatLng,
  DEMAK: [-6.8946, 110.6384] as LatLng,
  WELAHAN: [-6.7832, 110.7131] as LatLng,
  PECANGAAN: [-6.6956, 110.7068] as LatLng,
  PRUPUK: [-7.0728, 108.9990] as LatLng,
  PURWOKERTO: [-7.4193, 109.2221] as LatLng,
  KROYA: [-7.6327, 109.2535] as LatLng,
  KEBUMEN: [-7.6806, 109.6626] as LatLng,
  KUTOARJO: [-7.7263, 109.9070] as LatLng,
  WATES: [-7.8617, 110.1578] as LatLng,
  YOGYA: [-7.7892, 110.3635] as LatLng,
  KLATEN: [-7.7124, 110.6032] as LatLng,
  SOLO: [-7.5572, 110.8214] as LatLng,
  BRUMBUNG: [-7.0185, 110.5567] as LatLng,
  GUNDIH: [-7.2121, 110.9001] as LatLng,
  GUBUG: [-7.0510, 110.6606] as LatLng,
  NGROMBO: [-7.1636, 110.8966] as LatLng,
  CEPU: [-7.1526, 111.5912] as LatLng,

  // East Java
  SRAGEN: [-7.4293, 111.0186] as LatLng,
  MADIUN: [-7.6190, 111.5240] as LatLng,
  NGANJUK: [-7.5966, 111.9012] as LatLng,
  KERTOSONO: [-7.5924, 112.1008] as LatLng,
  MOJOKERTO: [-7.4724, 112.4342] as LatLng,
  BOJONEGORO: [-7.1642, 111.8866] as LatLng,
  BABAT: [-7.1072, 112.1649] as LatLng,
  LAMONGAN: [-7.1135, 112.4193] as LatLng,
  SURABAYA: [-7.2654, 112.7520] as LatLng,
  SIDOARJO: [-7.4566, 112.7130] as LatLng,
  BANGIL: [-7.5993, 112.7798] as LatLng,
  LAWANG: [-7.8355, 112.6979] as LatLng,
  KEDIRI: [-7.8174, 112.0155] as LatLng,
  BLITAR: [-8.1014, 112.1627] as LatLng,
  PASURUAN: [-7.6431, 112.9073] as LatLng,
  PROBOLINGGO: [-7.7457, 113.2156] as LatLng,
  KLAKAH: [-7.9977, 113.2494] as LatLng,
  JEMBER: [-8.1649, 113.7042] as LatLng,
  KALIBARU: [-8.2856, 113.9793] as LatLng,
  ROGOJAMPI: [-8.3081, 114.2944] as LatLng,
  SITUBONDO: [-7.7063, 114.0095] as LatLng,
  KETAPANG: [-8.1436, 114.3925] as LatLng,

  // Sumatra (Lampung), Bali & Lombok
  KALIANDA: [-5.7438, 105.5924] as LatLng,
  PANJANG: [-5.4685, 105.3186] as LatLng,
  GILIMANUK: [-8.1620, 114.4360] as LatLng,
  NEGARA: [-8.3563, 114.6194] as LatLng,
  PEKUTATAN: [-8.4268, 114.8280] as LatLng,
  TABANAN: [-8.5413, 115.1252] as LatLng,
  GIANYAR: [-8.5446, 115.3255] as LatLng,
  KUSAMBA: [-8.5608, 115.4250] as LatLng,
  GERUNG: [-8.6852, 116.1243] as LatLng,
  PRAYA: [-8.7052, 116.2704] as LatLng,
};

// Reusable multi-segment sub-corridors (all strictly on land!)
const JKT_TO_CRB: LatLng[] = [WP.BEKASI, WP.KARAWANG, WP.CIKAMPEK, WP.HAURGEULIS, WP.JATIBARANG, WP.CIREBON];
const CRB_TO_SMG: LatLng[] = [WP.BREBES, WP.TEGAL, WP.PEMALANG, WP.PEKALONGAN, WP.BATANG, WP.WELERI, WP.KALIWUNGU];
const CRB_TO_YOG: LatLng[] = [WP.PRUPUK, WP.PURWOKERTO, WP.KROYA, WP.KEBUMEN, WP.KUTOARJO, WP.WATES];
const SMG_TO_SBY: LatLng[] = [WP.GUBUG, WP.NGROMBO, WP.CEPU, WP.BOJONEGORO, WP.BABAT, WP.LAMONGAN];
const BDG_TO_YOG: LatLng[] = [WP.CICALENGKA, WP.CIBATU, WP.TASIKMALAYA, WP.BANJAR, WP.KROYA, WP.KEBUMEN, WP.KUTOARJO, WP.WATES];
const YOG_TO_SBY: LatLng[] = [WP.KLATEN, WP.SOLO, WP.SRAGEN, WP.MADIUN, WP.NGANJUK, WP.KERTOSONO, WP.MOJOKERTO];
const SBY_TO_BWI: LatLng[] = [WP.SIDOARJO, WP.BANGIL, WP.PASURUAN, WP.PROBOLINGGO, WP.KLAKAH, WP.JEMBER, WP.KALIBARU, WP.ROGOJAMPI];
const GLM_TO_DPS: LatLng[] = [WP.NEGARA, WP.PEKUTATAN, WP.TABANAN];

/**
 * Intermediate waypoints keyed by `${fromId}|${toId}` (order-insensitive via reverse lookup).
 * Every ground corridor stays strictly on land along real tracks/highways;
 * every ferry corridor stays strictly over open water.
 */
const CORRIDOR_WAYPOINTS: Record<string, LatLng[]> = {
  // Jakarta urban rail (KRL / LRT / KA Bandara)
  'KRL_PLM|KRL_SUD': [WP.TANAH_ABANG],
  'KRL_UI|KRL_SUD': [WP.PASAR_MINGGU, WP.MANGGARAI],
  'KRL_SUD|KAI_PSE': [WP.TANAH_ABANG, WP.DURI, WP.KAMPUNG_BANDAN],
  'KRL_SUD|CGK': [WP.TANAH_ABANG, WP.DURI, WP.BATUCEPER],
  'LRT_DKA|WHO_HLM': [WP.PANCORAN, WP.CAWANG_LRT],

  // Jakarta <-> Bandung / Jatinangor (Whoosh HSR & KAI Parahyangan)
  'WHO_HLM|WHO_TGL': [WP.CIKARANG, WP.KARAWANG, WP.PURWAKARTA, WP.PADALARANG, WP.CIMAHI],
  'JKT|BDG': [WP.BEKASI, WP.KARAWANG, WP.CIKAMPEK, WP.PURWAKARTA, WP.PADALARANG, WP.CIMAHI],

  // Jakarta <-> Cirebon / Semarang / Surabaya (Northern KAI Pantura Main Line)
  'KAI_PSE|CRB': JKT_TO_CRB.slice(0, -1),
  'JKT|CRB': JKT_TO_CRB.slice(0, -1),
  'CRB|SMG': CRB_TO_SMG,
  'KAI_PSE|SMG': [...JKT_TO_CRB, ...CRB_TO_SMG],
  'JKT|SMG': [...JKT_TO_CRB, ...CRB_TO_SMG],
  'KAI_PSE|SBY': [...JKT_TO_CRB, ...CRB_TO_SMG, WP.SEMARANG, ...SMG_TO_SBY],
  'JKT|SBY': [...JKT_TO_CRB, ...CRB_TO_SMG, WP.SEMARANG, ...SMG_TO_SBY],

  // Jakarta <-> Yogyakarta (Central-South KAI Line via Cirebon–Purwokerto–Kroya)
  'KAI_PSE|KAI_LPN': [...JKT_TO_CRB, ...CRB_TO_YOG],
  'KAI_PSE|YOG': [...JKT_TO_CRB, ...CRB_TO_YOG],
  'JKT|YOG': [...JKT_TO_CRB, ...CRB_TO_YOG],

  // Bandung <-> Central / East Java (KAI Southern Main Line & KA Harina North Line)
  'BDG|CRB': [WP.CIMAHI, WP.PADALARANG, WP.PURWAKARTA, WP.CIKAMPEK, WP.HAURGEULIS, WP.JATIBARANG],
  'BDG|SMG': [WP.CIMAHI, WP.PADALARANG, WP.PURWAKARTA, WP.CIKAMPEK, WP.HAURGEULIS, WP.JATIBARANG, WP.CIREBON, ...CRB_TO_SMG],
  'KAI_KAC|KAI_LPN': BDG_TO_YOG,
  'BDG|YOG': BDG_TO_YOG,
  'KAI_KAC|SLO': [...BDG_TO_YOG, WP.YOGYA, WP.KLATEN],
  'BDG|SLO': [...BDG_TO_YOG, WP.YOGYA, WP.KLATEN],
  'KAI_KAC|SBY': [...BDG_TO_YOG, WP.YOGYA, ...YOG_TO_SBY],
  'BDG|SBY': [...BDG_TO_YOG, WP.YOGYA, ...YOG_TO_SBY],
  'KAI_KAC|MLG': [...BDG_TO_YOG, WP.YOGYA, WP.KLATEN, WP.SOLO, WP.SRAGEN, WP.MADIUN, WP.NGANJUK, WP.KERTOSONO, WP.KEDIRI, WP.BLITAR],

  // Central & East Java Rail Corridors
  'SMG|SBY': SMG_TO_SBY,
  'SMG|SLO': [WP.BRUMBUNG, WP.GUNDIH],
  'KAI_LPN|SLO': [WP.KLATEN],
  'YOG|YIA': [WP.WATES],
  'KAI_LPN|SBY': YOG_TO_SBY,
  'YOG|SBY': YOG_TO_SBY,
  'SLO|SBY': [WP.SRAGEN, WP.MADIUN, WP.NGANJUK, WP.KERTOSONO, WP.MOJOKERTO],
  'KAI_LPN|BWI': [...YOG_TO_SBY, WP.SURABAYA, ...SBY_TO_BWI],
  'SBY|BWI': SBY_TO_BWI,
  'SBY|MLG': [WP.SIDOARJO, WP.BANGIL, WP.LAWANG],
  'MLG|BWI': [WP.LAWANG, WP.BANGIL, WP.PASURUAN, WP.PROBOLINGGO, WP.KLAKAH, WP.JEMBER, WP.KALIBARU, WP.ROGOJAMPI],

  // Coastal & Long-Distance Road Corridors (instant on-land fallback before OSRM refines)
  'SMG|PRT_JPR': [WP.DEMAK, WP.WELAHAN, WP.PECANGAAN],
  'TRM_KLD|PRT_MRK': [WP.TANGERANG, WP.BALARAJA, WP.SERANG, WP.CILEGON],
  'PRT_BKH|BDL': [WP.KALIANDA, WP.PANJANG],
  'GLM|DPS': GLM_TO_DPS,
  'PRT_SNR|PRT_PDB': [WP.GIANYAR, WP.KUSAMBA],
  'PRT_LMB|LOP': [WP.GERUNG, WP.PRAYA],
  'TRM_KPR|TRM_GIW': [...JKT_TO_CRB, ...CRB_TO_YOG],
  'TRM_CLY|TRM_GIW': BDG_TO_YOG,
  'TRM_CCH|TRM_GIW': BDG_TO_YOG,
  'TRM_CLY|TRM_BGS': [...BDG_TO_YOG, WP.YOGYA, ...YOG_TO_SBY],
  'TRM_BGS|DPS': [WP.SIDOARJO, WP.PASURUAN, WP.PROBOLINGGO, WP.SITUBONDO, WP.KETAPANG, WP.GILIMANUK, ...GLM_TO_DPS],
  'TRM_PGB|DPS': [...JKT_TO_CRB, ...CRB_TO_SMG, WP.SEMARANG, ...SMG_TO_SBY, WP.SURABAYA, WP.PROBOLINGGO, WP.SITUBONDO, WP.KETAPANG, WP.GILIMANUK, ...GLM_TO_DPS],
  'TRM_CCH|DPS': [...BDG_TO_YOG, WP.YOGYA, ...YOG_TO_SBY, WP.SURABAYA, WP.PROBOLINGGO, WP.SITUBONDO, WP.KETAPANG, WP.GILIMANUK, ...GLM_TO_DPS],

  // Open-Water Ferry Sea Lanes (stay strictly over water, entering harbor mouths cleanly)
  'PRT_JPR|PRT_KMJ': [[-6.25, 110.52]],
  'PRT_MRK|PRT_BKH': [[-5.905, 105.875]],
  'PRT_SNR|PRT_NPD': [[-8.670, 115.380]],
  'PRT_PDB|PRT_LMB': [[-8.625, 115.795], [-8.718, 116.015]],
};

/**
 * Returns realistic multi-point corridor geometry (snapped exactly to origin & destination
 * coordinates) so rail lines, coastal roads, and ferry sea lanes NEVER cut across
 * water/landmasses in impossible straight lines.
 */
export function getCorridorGeometry(
  from: PlacePoint,
  to: PlacePoint,
  mode: TransportMode
): LatLng[] | null {
  if (mode === 'Flight') return null; // Flights use great-circle curved air arcs

  const forward = CORRIDOR_WAYPOINTS[`${from.id}|${to.id}`];
  if (forward && forward.length > 0) {
    return [[from.latitude, from.longitude], ...forward, [to.latitude, to.longitude]];
  }

  const reverse = CORRIDOR_WAYPOINTS[`${to.id}|${from.id}`];
  if (reverse && reverse.length > 0) {
    return [[from.latitude, from.longitude], ...[...reverse].reverse(), [to.latitude, to.longitude]];
  }

  return null;
}
