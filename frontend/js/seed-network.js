/**
 * Exact Typed Indonesian Transit Hub Registry & Multi-Criteria Pareto Solver.
 *
 * Every single node represents a REAL physical facility with exact GPS coordinates,
 * strict `hubType`, and real street address so modes ONLY depart from where they
 * actually operate in Indonesia:
 * - Shuttle -> ShuttlePool (Slipi, Semanggi, Fatmawati, Pasteur, Dipatiukur, Jatinangor, Cileunyi)
 * - Bus AKAP -> BusTerminal (Kampung Rambutan, Pulo Gebang, Kalideres, Leuwi Panjang, Bungurasih, Mengwi)
 * - Train KAI -> TrainStation (Pasar Senen for Ekonomi/PSO, Gambir for Eksekutif, Bandung, Yogyakarta, Gubeng, Ketapang)
 * - Whoosh -> HighSpeedRail (Halim, Padalarang, Tegalluar)
 * - MRT / KRL / LRT / TransJakarta -> Real Jakarta urban transit stations & BRT stops!
 */

export const PREVIEW_PLACES = [
  // === JAKARTA: URBAN TRANSIT (MRT, KRL, LRT, TransJakarta) ===
  {
    id: 'TJ_SLP',
    name: 'Halte TransJakarta Slipi Kemanggisan',
    address: 'Jl. Letjen S. Parman, Palmerah',
    city: 'Jakarta Barat',
    hubType: 'TransJakartaStop',
    latitude: -6.1972,
    longitude: 106.7975,
  },
  {
    id: 'TJ_SMG',
    name: 'Halte TransJakarta Semanggi',
    address: 'Jl. Jend. Sudirman, Semanggi',
    city: 'Jakarta Selatan',
    hubType: 'TransJakartaStop',
    latitude: -6.2216,
    longitude: 106.8136,
  },
  {
    id: 'TJ_CWG',
    name: 'Halte TransJakarta Cawang Sentral',
    address: 'Jl. Mayjen Sutoyo, Cawang',
    city: 'Jakarta Timur',
    hubType: 'TransJakartaStop',
    latitude: -6.2504,
    longitude: 106.8732,
  },
  {
    id: 'KRL_PLM',
    name: 'Stasiun KRL Palmerah',
    address: 'Jl. Tentara Pelajar, Tanah Abang',
    city: 'Jakarta Pusat',
    hubType: 'KrlStation',
    latitude: -6.2072,
    longitude: 106.7975,
  },
  {
    id: 'KRL_SUD',
    name: 'Stasiun KRL Sudirman / BNI City',
    address: 'Jl. Kendal, Dukuh Atas',
    city: 'Jakarta Pusat',
    hubType: 'KrlStation',
    latitude: -6.2024,
    longitude: 106.8235,
  },
  {
    id: 'MRT_BLM',
    name: 'Stasiun MRT Blok M BCA',
    address: 'Jl. Panglima Polim, Kebayoran Baru',
    city: 'Jakarta Selatan',
    hubType: 'MrtStation',
    latitude: -6.2445,
    longitude: 106.7981,
  },
  {
    id: 'MRT_SNY',
    name: 'Stasiun MRT Senayan Mastercard',
    address: 'Jl. Jend. Sudirman, Senayan',
    city: 'Jakarta Selatan',
    hubType: 'MrtStation',
    latitude: -6.2267,
    longitude: 106.8025,
  },
  {
    id: 'MRT_DKA',
    name: 'Stasiun MRT Dukuh Atas BNI',
    address: 'Jl. Jend. Sudirman, Dukuh Atas',
    city: 'Jakarta Pusat',
    hubType: 'MrtStation',
    latitude: -6.2008,
    longitude: 106.8228,
  },
  {
    id: 'MRT_LBB',
    name: 'Stasiun MRT Lebak Bulus Grab',
    address: 'Jl. Lebak Bulus Raya, Cilandak',
    city: 'Jakarta Selatan',
    hubType: 'MrtStation',
    latitude: -6.2894,
    longitude: 106.7749,
  },
  {
    id: 'LRT_DKA',
    name: 'Stasiun LRT Dukuh Atas',
    address: 'Jl. Galunggung, Setiabudi',
    city: 'Jakarta Selatan',
    hubType: 'LrtStation',
    latitude: -6.2054,
    longitude: 106.8252,
  },

  // === JAKARTA: SHUTTLE POOLS, BUS TERMINALS, KAI STATIONS, WHOOSH, AIRPORT ===
  {
    id: 'SHT_SLP',
    name: 'Pool Shuttle Slipi (DayTrans / Cititrans)',
    address: 'Jl. Letjen S. Parman Kav. 62, Slipi',
    city: 'Jakarta Barat',
    hubType: 'ShuttlePool',
    latitude: -6.1912,
    longitude: 106.7972,
  },
  {
    id: 'SHT_SMG',
    name: 'Pool Shuttle Semanggi / Plaza Semanggi',
    address: 'Jl. Jend. Sudirman Kav. 50, Semanggi',
    city: 'Jakarta Selatan',
    hubType: 'ShuttlePool',
    latitude: -6.2206,
    longitude: 106.8143,
  },
  {
    id: 'SHT_FTW',
    name: 'Pool Shuttle Fatmawati / Lebak Bulus',
    address: 'Jl. RS Fatmawati Raya, Cilandak',
    city: 'Jakarta Selatan',
    hubType: 'ShuttlePool',
    latitude: -6.2916,
    longitude: 106.7955,
  },
  {
    id: 'TRM_KPR',
    name: 'Terminal Bus Kampung Rambutan',
    address: 'Jl. TB Simatupang, Ciracas',
    city: 'Jakarta Timur',
    hubType: 'BusTerminal',
    latitude: -6.3095,
    longitude: 106.8824,
  },
  {
    id: 'TRM_PGB',
    name: 'Terminal Terpadu Pulo Gebang',
    address: 'Jl. Sejajar Sisi Tol Timur, Cakung',
    city: 'Jakarta Timur',
    hubType: 'BusTerminal',
    latitude: -6.2116,
    longitude: 106.9516,
  },
  {
    id: 'KAI_PSE',
    name: 'Stasiun Pasar Senen (KAI Ekonomi/Campuran)',
    address: 'Jl. Stasiun Senen No. 14, Senen',
    city: 'Jakarta Pusat',
    hubType: 'TrainStation',
    latitude: -6.1742,
    longitude: 106.8442,
  },
  {
    id: 'JKT',
    name: 'Stasiun Gambir (KAI Eksekutif)',
    address: 'Jl. Medan Merdeka Timur No. 1, Gambir',
    city: 'Jakarta Pusat',
    hubType: 'TrainStation',
    latitude: -6.1766,
    longitude: 106.8306,
  },
  {
    id: 'WHO_HLM',
    name: 'Stasiun Whoosh Halim (KCIC)',
    address: 'Jl. Akses Kereta Cepat, Makasar',
    city: 'Jakarta Timur',
    hubType: 'HighSpeedRail',
    latitude: -6.2458,
    longitude: 106.8856,
  },
  {
    id: 'CGK',
    name: 'Bandara Soekarno-Hatta (CGK)',
    address: 'Pajang, Benda, Tangerang',
    city: 'Tangerang',
    hubType: 'Airport',
    latitude: -6.1256,
    longitude: 106.6559,
  },

  // === BANDUNG & JATINANGOR: SHUTTLE POOLS, WHOOSH, TERMINAL, KAI ===
  {
    id: 'SHT_JTN',
    name: 'Pool Shuttle Jatinangor (Depan Jatos)',
    address: 'Jl. Raya Jatinangor No. 150, Sumedang',
    city: 'Jatinangor',
    hubType: 'ShuttlePool',
    latitude: -6.9334,
    longitude: 107.7722,
  },
  {
    id: 'TRM_CLY',
    name: 'Pool Bus / Gerbang Tol Cileunyi',
    address: 'Jl. Raya Cileunyi, Kab. Bandung',
    city: 'Cileunyi',
    hubType: 'BusTerminal',
    latitude: -6.9397,
    longitude: 107.7525,
  },
  {
    id: 'SHT_PST',
    name: 'Pool Shuttle Pasteur (Cititrans / DayTrans)',
    address: 'Jl. Dr. Djunjunan (Pasteur), Bandung',
    city: 'Bandung',
    hubType: 'ShuttlePool',
    latitude: -6.8937,
    longitude: 107.5865,
  },
  {
    id: 'WHO_TGL',
    name: 'Stasiun Whoosh Tegalluar Summarecon',
    address: 'Cibiru Hilir, Cileunyi, Kab. Bandung',
    city: 'Bandung Timur',
    hubType: 'HighSpeedRail',
    latitude: -6.9648,
    longitude: 107.7169,
  },
  {
    id: 'BDG',
    name: 'Stasiun Bandung (Hall)',
    address: 'Jl. Stasiun Barat, Kebon Jeruk',
    city: 'Bandung',
    hubType: 'TrainStation',
    latitude: -6.9126,
    longitude: 107.6024,
  },

  // === CENTRAL & EAST JAVA + BALI HUBS ===
  {
    id: 'SMG',
    name: 'Stasiun Semarang Tawang',
    address: 'Jl. Taman Tawang No. 1, Semarang Utara',
    city: 'Semarang',
    hubType: 'TrainStation',
    latitude: -6.9643,
    longitude: 110.4278,
  },
  {
    id: 'YOG',
    name: 'Stasiun Yogyakarta (Tugu)',
    address: 'Jl. Margo Utomo, Gedong Tengen',
    city: 'Yogyakarta',
    hubType: 'TrainStation',
    latitude: -7.7892,
    longitude: 110.3635,
  },
  {
    id: 'TRM_GIW',
    name: 'Terminal Bus Giwangan',
    address: 'Jl. Imogiri Timur, Umbulharjo',
    city: 'Yogyakarta',
    hubType: 'BusTerminal',
    latitude: -7.8342,
    longitude: 110.3924,
  },
  {
    id: 'SBY',
    name: 'Stasiun Surabaya Gubeng',
    address: 'Jl. Gubeng Masjid, Tambaksari',
    city: 'Surabaya',
    hubType: 'TrainStation',
    latitude: -7.2654,
    longitude: 112.7520,
  },
  {
    id: 'TRM_BGS',
    name: 'Terminal Bus Purabaya (Bungurasih)',
    address: 'Jl. Letjen Sutoyo, Waru, Sidoarjo',
    city: 'Surabaya',
    hubType: 'BusTerminal',
    latitude: -7.3511,
    longitude: 112.7250,
  },
  {
    id: 'SUB',
    name: 'Bandara Internasional Juanda (SUB)',
    address: 'Jl. Ir. H. Juanda, Sedati, Sidoarjo',
    city: 'Surabaya',
    hubType: 'Airport',
    latitude: -7.3798,
    longitude: 112.7868,
  },
  {
    id: 'MLG',
    name: 'Stasiun Malang Kota Baru',
    address: 'Jl. Trunojoyo No. 10, Klojen',
    city: 'Malang',
    hubType: 'TrainStation',
    latitude: -7.9774,
    longitude: 112.6370,
  },
  {
    id: 'BWI',
    name: 'Stasiun Ketapang & Pelabuhan Ketapang',
    address: 'Jl. Gatot Subroto, Kalipuro',
    city: 'Banyuwangi',
    hubType: 'FerryPort',
    latitude: -8.1436,
    longitude: 114.3925,
  },
  {
    id: 'GLM',
    name: 'Pelabuhan & Terminal Gilimanuk',
    address: 'Gilimanuk, Melaya, Jembrana',
    city: 'Jembrana',
    hubType: 'FerryPort',
    latitude: -8.1620,
    longitude: 114.4360,
  },
  {
    id: 'DPS',
    name: 'Terminal Bus Mengwi (Denpasar)',
    address: 'Jl. Raya Mengwi, Badung',
    city: 'Denpasar',
    hubType: 'BusTerminal',
    latitude: -8.5453,
    longitude: 115.1778,
  },
  {
    id: 'NGU',
    name: 'Bandara I Gusti Ngurah Rai (DPS)',
    address: 'Jl. Raya Gusti Ngurah Rai, Tuban, Badung',
    city: 'Badung',
    hubType: 'Airport',
    latitude: -8.7482,
    longitude: 115.1672,
  },
];

const RAW_CORRIDORS = [
  // === JAKARTA URBAN TRANSIT NETWORK (Verified official flat/distance fares!) ===
  // TransJakarta (Rp 3.500 flat official tariff!)
  { from: 'TJ_SLP', to: 'TJ_SMG', mode: 'TransJakarta', fare: 3500, minutes: 18, quality: 'Verified', note: 'Koridor 9 (Pluit–Pinang Ranti)' },
  { from: 'TJ_SMG', to: 'TJ_CWG', mode: 'TransJakarta', fare: 3500, minutes: 26, quality: 'Verified', note: 'Koridor 9 via Gatot Subroto' },
  { from: 'TJ_CWG', to: 'TRM_KPR', mode: 'TransJakarta', fare: 3500, minutes: 24, quality: 'Verified', note: 'Koridor 7 (Kampung Rambutan)' },
  { from: 'TJ_CWG', to: 'WHO_HLM', mode: 'TransJakarta', fare: 3500, minutes: 14, quality: 'Verified', note: 'Koridor 7W (Cawang–Stasiun Whoosh Halim)' },
  { from: 'TJ_SLP', to: 'JKT', mode: 'TransJakarta', fare: 3500, minutes: 32, quality: 'Verified', note: 'Koridor 9 + 1A / 2 via Harmoni' },
  { from: 'TJ_SLP', to: 'KAI_PSE', mode: 'TransJakarta', fare: 3500, minutes: 38, quality: 'Verified', note: 'Koridor 9 + 2 (via Kwitang/Senen)' },

  // Walking interchanges between adjacent Jakarta transit stations
  { from: 'TJ_SLP', to: 'SHT_SLP', mode: 'Walk', fare: 0, minutes: 8, quality: 'Verified', note: 'Jalan kaki 650m sepanjang Jl. S. Parman' },
  { from: 'TJ_SMG', to: 'SHT_SMG', mode: 'Walk', fare: 0, minutes: 4, quality: 'Verified', note: 'Jalan kaki 250m ke Plaza Semanggi' },
  { from: 'KRL_SUD', to: 'MRT_DKA', mode: 'Walk', fare: 0, minutes: 4, quality: 'Verified', note: 'Terowongan Kendal Dukuh Atas (250m)' },
  { from: 'MRT_DKA', to: 'LRT_DKA', mode: 'Walk', fare: 0, minutes: 7, quality: 'Verified', note: 'JPO Integrasi Dukuh Atas (500m)' },
  { from: 'KRL_SUD', to: 'LRT_DKA', mode: 'Walk', fare: 0, minutes: 7, quality: 'Verified', note: 'JPO Integrasi Dukuh Atas (500m)' },
  { from: 'MRT_SNY', to: 'TJ_SMG', mode: 'Walk', fare: 0, minutes: 12, quality: 'Verified', note: 'Jalan kaki Sudirman–Semanggi (900m)' },
  { from: 'MRT_LBB', to: 'SHT_FTW', mode: 'Ojek', fare: 10000, minutes: 8, quality: 'Estimated', note: 'Ojek 2.3 km ke Pool Fatmawati' },

  // MRT Jakarta (Official tariff table)
  { from: 'MRT_LBB', to: 'MRT_BLM', mode: 'MRT', fare: 7000, minutes: 13, quality: 'Verified', note: 'MRT Lin Utara–Selatan' },
  { from: 'MRT_BLM', to: 'MRT_SNY', mode: 'MRT', fare: 5000, minutes: 6, quality: 'Verified', note: 'MRT Lin Utara–Selatan' },
  { from: 'MRT_SNY', to: 'MRT_DKA', mode: 'MRT', fare: 6000, minutes: 9, quality: 'Verified', note: 'MRT Lin Utara–Selatan' },

  // KRL Commuter Line + KA Bandara (Official tariff)
  { from: 'KRL_PLM', to: 'KRL_SUD', mode: 'KRL', fare: 3000, minutes: 18, quality: 'Verified', note: 'KRL Rangkasbitung → Tanah Abang → Sudirman' },
  { from: 'KRL_SUD', to: 'CGK', mode: 'Train', fare: 70000, minutes: 48, quality: 'Verified', note: 'KA Bandara Soekarno-Hatta (BNI City–CGK)' },
  { from: 'KRL_SUD', to: 'KAI_PSE', mode: 'KRL', fare: 3000, minutes: 24, quality: 'Verified', note: 'KRL Lin Lingkar (Sudirman–Pasar Senen)' },

  // LRT Jabodebek (Official tariff)
  { from: 'LRT_DKA', to: 'WHO_HLM', mode: 'LRT', fare: 12000, minutes: 22, quality: 'Verified', note: 'LRT Jabodebek Lin Bekasi (Dukuh Atas–Halim)' },

  // === JAKARTA <-> JATINANGOR / BANDUNG (REAL SHUTTLE POOLS, BUS, WHOOSH, KAI) ===
  // Direct Shuttle Jakarta -> Jatinangor (no need to go to Bandung city center!)
  { from: 'SHT_SLP', to: 'SHT_JTN', mode: 'Shuttle', fare: 115000, minutes: 195, quality: 'Estimated', note: 'DayTrans / Cititrans Slipi–Jatinangor (Tol Cipularang)' },
  { from: 'SHT_SMG', to: 'SHT_JTN', mode: 'Shuttle', fare: 120000, minutes: 190, quality: 'Estimated', note: 'Cititrans / Bhinneka Semanggi–Jatinangor' },
  { from: 'SHT_FTW', to: 'SHT_JTN', mode: 'Shuttle', fare: 125000, minutes: 185, quality: 'Estimated', note: 'Cititrans Fatmawati–Jatinangor' },

  // Shuttle Jakarta -> Bandung Pasteur
  { from: 'SHT_SLP', to: 'SHT_PST', mode: 'Shuttle', fare: 110000, minutes: 165, quality: 'Estimated', note: 'DayTrans / Pasteur Trans Slipi–Pasteur' },
  { from: 'SHT_SMG', to: 'SHT_PST', mode: 'Shuttle', fare: 115000, minutes: 160, quality: 'Estimated', note: 'Cititrans Semanggi–Pasteur' },

  // Economical Intercity Bus (Primajasa Kampung Rambutan <-> Cileunyi/Jatinangor!)
  { from: 'TRM_KPR', to: 'TRM_CLY', mode: 'Bus', fare: 60000, minutes: 195, quality: 'Verified', note: 'Bus Primajasa AC (Kp. Rambutan–Cileunyi)' },
  { from: 'TRM_CLY', to: 'SHT_JTN', mode: 'Bus', fare: 5000, minutes: 15, quality: 'Estimated', note: 'Angkot / Damri Cileunyi–Jatinangor' },

  // Whoosh High-Speed Rail (Halim <-> Tegalluar — only 12 km from UNPAD Jatinangor!)
  { from: 'WHO_HLM', to: 'WHO_TGL', mode: 'Whoosh', fare: 200000, minutes: 46, quality: 'Verified', note: 'KCIC Whoosh Premium Economy (Halim–Tegalluar)' },

  // KAI Train Jakarta Gambir <-> Stasiun Bandung
  { from: 'JKT', to: 'BDG', mode: 'Train', fare: 150000, minutes: 175, quality: 'Verified', note: 'KA Parahyangan (Gambir–Bandung)' },
  { from: 'SHT_PST', to: 'BDG', mode: 'Ojek', fare: 14000, minutes: 18, quality: 'Estimated', note: 'Ojek 4.2 km Pasteur–St. Bandung' },

  // === JAVA <-> BALI CORRIDORS (REAL STATIONS, TERMINALS, PORTS & AIRPORTS) ===
  // KAI Economy (Pasar Senen!) & Executive (Gambir)
  { from: 'KAI_PSE', to: 'SBY', mode: 'Train', fare: 150000, minutes: 660, quality: 'Verified', note: 'KA Jayakarta / Airlangga (Pasar Senen–Surabaya)' },
  { from: 'KAI_PSE', to: 'YOG', mode: 'Train', fare: 135000, minutes: 465, quality: 'Verified', note: 'KA Bengawan / Progo (Pasar Senen–Yogyakarta)' },
  { from: 'KAI_PSE', to: 'SMG', mode: 'Train', fare: 115000, minutes: 345, quality: 'Verified', note: 'KA Airlangga / Tawang Jaya' },
  { from: 'JKT', to: 'YOG', mode: 'Train', fare: 390000, minutes: 390, quality: 'Verified', note: 'KA Taksaka Eksekutif (Gambir–Yogyakarta)' },
  { from: 'JKT', to: 'SBY', mode: 'Train', fare: 540000, minutes: 495, quality: 'Verified', note: 'KA Argo Bromo Anggrek / Bima (Gambir–Surabaya)' },
  { from: 'BDG', to: 'YOG', mode: 'Train', fare: 195000, minutes: 410, quality: 'Verified', note: 'KA Lodaya / Malabar (Bandung–Yogyakarta)' },
  { from: 'SMG', to: 'SBY', mode: 'Train', fare: 105000, minutes: 245, quality: 'Verified', note: 'KA Ambarawa / Dharmawangsa' },
  { from: 'YOG', to: 'SBY', mode: 'Train', fare: 95000, minutes: 255, quality: 'Verified', note: 'KA Sri Tanjung / Sancaka' },
  { from: 'SBY', to: 'BWI', mode: 'Train', fare: 88000, minutes: 360, quality: 'Verified', note: 'KA Sri Tanjung / Probowangi (Gubeng–Ketapang)' },
  { from: 'SBY', to: 'MLG', mode: 'Train', fare: 35000, minutes: 120, quality: 'Verified', note: 'Commuter Line Penataran' },
  { from: 'MLG', to: 'BWI', mode: 'Train', fare: 62000, minutes: 410, quality: 'Verified', note: 'KA Tawang Alun (Malang–Ketapang)' },

  // Ferry ASDP (Exact Ketapang <-> Gilimanuk)
  { from: 'BWI', to: 'GLM', mode: 'Ferry', fare: 10600, minutes: 45, quality: 'Verified', note: 'ASDP Ferizy Ketapang–Gilimanuk (Pejalan Kaki)' },

  // Bus AKAP / AKDP (Only between REAL Bus Terminals / Ports!)
  { from: 'GLM', to: 'DPS', mode: 'Bus', fare: 60000, minutes: 225, quality: 'Estimated', note: 'Bus AKDP Gilimanuk–Terminal Mengwi' },
  { from: 'TRM_PGB', to: 'DPS', mode: 'Bus', fare: 540000, minutes: 1440, quality: 'Estimated', note: 'Bus AKAP Gunung Harta / Pahala Kencana (Pulo Gebang–Mengwi)' },
  { from: 'TRM_KPR', to: 'TRM_GIW', mode: 'Bus', fare: 210000, minutes: 540, quality: 'Estimated', note: 'Bus AKAP Eksekutif (Kp. Rambutan–Giwangan)' },
  { from: 'TRM_BGS', to: 'DPS', mode: 'Bus', fare: 215000, minutes: 660, quality: 'Estimated', note: 'Bus Malam Purabaya–Terminal Mengwi' },
  { from: 'SBY', to: 'TRM_BGS', mode: 'Ojek', fare: 26000, minutes: 28, quality: 'Estimated', note: 'Ojek 10.5 km Gubeng–Terminal Purabaya' },
  { from: 'SBY', to: 'SUB', mode: 'Ojek', fare: 42000, minutes: 38, quality: 'Estimated', note: 'Ojek 17 km Gubeng–Bandara Juanda' },
  { from: 'TRM_GIW', to: 'YOG', mode: 'Ojek', fare: 18000, minutes: 20, quality: 'Estimated', note: 'Ojek 6.5 km Giwangan–St. Tugu' },

  // Direct Flights (ONLY Airport <-> Airport!)
  { from: 'CGK', to: 'NGU', mode: 'Flight', fare: 1180000, minutes: 115, quality: 'Estimated', note: 'Penerbangan langsung CGK–DPS (termasuk waktu boarding 60m)', extraBuffer: 60 },
  { from: 'CGK', to: 'SUB', mode: 'Flight', fare: 880000, minutes: 90, quality: 'Estimated', note: 'Penerbangan langsung CGK–SUB' },
  { from: 'SUB', to: 'NGU', mode: 'Flight', fare: 620000, minutes: 60, quality: 'Estimated', note: 'Penerbangan langsung SUB–DPS' },

  // Bali Airport <-> Mengwi
  { from: 'NGU', to: 'DPS', mode: 'Bus', fare: 20000, minutes: 70, quality: 'Verified', note: 'Trans Metro Dewata (Bandara–Mengwi)' },
];

export const PREVIEW_CONNECTIONS = RAW_CORRIDORS.flatMap((c) => [
  {
    fromPlaceId: c.from,
    toPlaceId: c.to,
    mode: c.mode,
    fareRupiah: c.fare,
    minutes: c.minutes + (c.extraBuffer || 0),
    fareQuality: c.quality,
    note: c.note,
  },
  {
    fromPlaceId: c.to,
    toPlaceId: c.from,
    mode: c.mode,
    fareRupiah: c.fare,
    minutes: c.minutes + (c.extraBuffer || 0),
    fareQuality: c.quality,
    note: c.note,
  },
]);

export function computeOverallQuality(legs) {
  if (legs.some((l) => l.fareQuality === 'Unavailable')) return 'Unavailable';
  if (legs.some((l) => l.fareQuality === 'Estimated')) return 'Estimated';
  return 'Verified';
}

export function findParetoPreviewJourneys(
  fromPlaceId,
  toPlaceId,
  allowedModesSet,
  extraConnections = []
) {
  if (!fromPlaceId || !toPlaceId || fromPlaceId === toPlaceId) {
    return [];
  }

  const adj = new Map();
  const addEdge = (conn) => {
    if (allowedModesSet && !allowedModesSet.has(conn.mode)) return;
    if (!adj.has(conn.fromPlaceId)) adj.set(conn.fromPlaceId, []);
    adj.get(conn.fromPlaceId).push(conn);
  };

  for (const conn of PREVIEW_CONNECTIONS) addEdge(conn);
  for (const conn of extraConnections) addEdge(conn);

  const settledByNode = new Map();
  const queue = [
    {
      node: fromPlaceId,
      cost: 0,
      minutes: 0,
      transfers: -1,
      visited: new Set([fromPlaceId]),
      legs: [],
    },
  ];

  const isDominated = (candidate, existingList) =>
    existingList.some(
      (e) =>
        e.cost <= candidate.cost &&
        e.minutes <= candidate.minutes &&
        e.transfers <= candidate.transfers &&
        (e.cost < candidate.cost || e.minutes < candidate.minutes || e.transfers < candidate.transfers)
    );

  const destinationLabels = [];
  const MAX_LEGS = 7;
  const MAX_ITERATIONS = 7000;
  let iterations = 0;

  while (queue.length > 0 && iterations < MAX_ITERATIONS) {
    iterations += 1;
    queue.sort((a, b) => a.cost / 10000 + a.minutes / 10 - (b.cost / 10000 + b.minutes / 10));
    const current = queue.shift();

    const existing = settledByNode.get(current.node) || [];
    if (isDominated(current, existing)) continue;

    const filtered = existing.filter(
      (e) =>
        !(
          current.cost <= e.cost &&
          current.minutes <= e.minutes &&
          current.transfers <= e.transfers &&
          (current.cost < e.cost || current.minutes < e.minutes || current.transfers < e.transfers)
        )
    );
    filtered.push(current);
    settledByNode.set(current.node, filtered);

    if (current.node === toPlaceId) {
      if (!isDominated(current, destinationLabels)) {
        destinationLabels.push(current);
      }
      continue;
    }

    if (current.legs.length >= MAX_LEGS) continue;

    const outgoing = adj.get(current.node) || [];
    for (const leg of outgoing) {
      if (current.visited.has(leg.toPlaceId)) continue;
      // Avoid nonsensical double-Ojek chaining (Ojek -> Hub -> Ojek)
      const prevLeg = current.legs[current.legs.length - 1];
      if (prevLeg && prevLeg.mode === 'Ojek' && leg.mode === 'Ojek') continue;

      const nextVisited = new Set(current.visited);
      nextVisited.add(leg.toPlaceId);

      const next = {
        node: leg.toPlaceId,
        cost: current.cost + leg.fareRupiah,
        minutes: current.minutes + leg.minutes,
        transfers: current.legs.length,
        visited: nextVisited,
        legs: [...current.legs, leg],
      };

      const targetSettled = settledByNode.get(leg.toPlaceId) || [];
      if (!isDominated(next, targetSettled) && !isDominated(next, destinationLabels)) {
        queue.push(next);
      }
    }
  }

  const pareto = destinationLabels.filter((lbl, idx, arr) => {
    const dominated = arr.some(
      (o, oIdx) =>
        oIdx !== idx &&
        o.cost <= lbl.cost &&
        o.minutes <= lbl.minutes &&
        o.transfers <= lbl.transfers &&
        (o.cost < lbl.cost || o.minutes < lbl.minutes || o.transfers < lbl.transfers)
    );
    return !dominated;
  });

  const uniqueMap = new Map();
  for (const lbl of pareto) {
    const signature = lbl.legs.map((l) => `${l.fromPlaceId}-${l.mode}-${l.toPlaceId}`).join('|');
    if (!uniqueMap.has(signature)) {
      uniqueMap.set(signature, {
        fromPlaceId,
        toPlaceId,
        totalFareRupiah: lbl.cost,
        totalMinutes: lbl.minutes,
        transferCount: Math.max(0, lbl.legs.length - 1),
        overallQuality: computeOverallQuality(lbl.legs),
        legs: lbl.legs,
        sourceMode: 'preview',
      });
    }
  }

  const results = Array.from(uniqueMap.values()).sort((a, b) => a.totalFareRupiah - b.totalFareRupiah);
  const tagged = tagParetoStrategies(results);

  const priorityTags = new Set(['cheapest', 'fastest', 'balanced']);
  const priority = tagged.filter((j) => priorityTags.has(j.strategyTag));
  const others = tagged.filter((j) => !priorityTags.has(j.strategyTag));
  return [...priority, ...others].slice(0, 5);
}

export function tagParetoStrategies(journeys) {
  if (!journeys || journeys.length === 0) return [];

  let cheapestIdx = 0;
  let fastestIdx = 0;
  for (let i = 1; i < journeys.length; i++) {
    if (
      journeys[i].totalFareRupiah < journeys[cheapestIdx].totalFareRupiah ||
      (journeys[i].totalFareRupiah === journeys[cheapestIdx].totalFareRupiah &&
        journeys[i].totalMinutes < journeys[cheapestIdx].totalMinutes)
    ) {
      cheapestIdx = i;
    }
    if (
      journeys[i].totalMinutes < journeys[fastestIdx].totalMinutes ||
      (journeys[i].totalMinutes === journeys[fastestIdx].totalMinutes &&
        journeys[i].totalFareRupiah < journeys[fastestIdx].totalFareRupiah)
    ) {
      fastestIdx = i;
    }
  }

  let balancedIdx = -1;
  if (journeys.length >= 3) {
    const minCost = journeys[cheapestIdx].totalFareRupiah;
    const maxCost = Math.max(...journeys.map((j) => j.totalFareRupiah));
    const minTime = journeys[fastestIdx].totalMinutes;
    const maxTime = Math.max(...journeys.map((j) => j.totalMinutes));
    let bestScore = Infinity;

    journeys.forEach((j, idx) => {
      if (idx === cheapestIdx || idx === fastestIdx) return;
      const normCost = maxCost === minCost ? 0 : (j.totalFareRupiah - minCost) / (maxCost - minCost);
      const normTime = maxTime === minTime ? 0 : (j.totalMinutes - minTime) / (maxTime - minTime);
      const dist = Math.hypot(normCost, normTime);
      if (dist < bestScore) {
        bestScore = dist;
        balancedIdx = idx;
      }
    });
  }

  return journeys.map((j, idx) => {
    let strategyTag = 'pareto';
    let strategyLabel = 'Alternatif';
    if (idx === cheapestIdx && idx === fastestIdx) {
      strategyTag = 'cheapest';
      strategyLabel = 'Optimal';
    } else if (idx === cheapestIdx) {
      strategyTag = 'cheapest';
      strategyLabel = 'Termurah';
    } else if (idx === fastestIdx) {
      strategyTag = 'fastest';
      strategyLabel = 'Tercepat';
    } else if (idx === balancedIdx) {
      strategyTag = 'balanced';
      strategyLabel = 'Seimbang';
    }
    return { ...j, strategyTag, strategyLabel };
  });
}
