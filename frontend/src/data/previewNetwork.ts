import type { DataQuality, JourneyLeg, PlacePoint, TransportMode } from '../types/transit';

export const PREVIEW_HUBS: PlacePoint[] = [
  // Jakarta Urban Transit
  { id: 'TJ_SLP', code: 'TJ_SLP', name: 'Halte TransJakarta Slipi Kemanggisan', address: 'Jl. Letjen S. Parman, Palmerah', city: 'Jakarta Barat', hubType: 'TransJakartaStop', latitude: -6.2016, longitude: 106.7997, isCustom: false },
  { id: 'TJ_SMG', code: 'TJ_SMG', name: 'Halte TransJakarta Semanggi', address: 'Jl. Jend. Sudirman, Semanggi', city: 'Jakarta Selatan', hubType: 'TransJakartaStop', latitude: -6.2216, longitude: 106.8136, isCustom: false },
  { id: 'TJ_CWG', code: 'TJ_CWG', name: 'Halte TransJakarta Cawang Sentral', address: 'Jl. Mayjen Sutoyo, Cawang', city: 'Jakarta Timur', hubType: 'TransJakartaStop', latitude: -6.2504, longitude: 106.8732, isCustom: false },
  { id: 'KRL_PLM', code: 'KRL_PLM', name: 'Stasiun KRL Palmerah', address: 'Jl. Tentara Pelajar, Tanah Abang', city: 'Jakarta Pusat', hubType: 'KrlStation', latitude: -6.2072, longitude: 106.7975, isCustom: false },
  { id: 'KRL_SUD', code: 'KRL_SUD', name: 'Stasiun BNI City / Sudirman', address: 'Jl. Tanjung Karang, Dukuh Atas', city: 'Jakarta Pusat', hubType: 'KrlStation', latitude: -6.2007, longitude: 106.8188, isCustom: false },
  { id: 'KRL_UI', code: 'KRL_UI', name: 'Stasiun KRL Universitas Indonesia', address: 'Pondok Cina, Beji, Depok', city: 'Depok', hubType: 'KrlStation', latitude: -6.3606, longitude: 106.8318, isCustom: false },
  { id: 'MRT_BLM', code: 'MRT_BLM', name: 'Stasiun MRT Blok M BCA', address: 'Jl. Panglima Polim, Kebayoran Baru', city: 'Jakarta Selatan', hubType: 'MrtStation', latitude: -6.2445, longitude: 106.7981, isCustom: false },
  { id: 'MRT_SNY', code: 'MRT_SNY', name: 'Stasiun MRT Senayan Mastercard', address: 'Jl. Jend. Sudirman, Senayan', city: 'Jakarta Selatan', hubType: 'MrtStation', latitude: -6.2267, longitude: 106.8025, isCustom: false },
  { id: 'MRT_DKA', code: 'MRT_DKA', name: 'Stasiun MRT Dukuh Atas BNI', address: 'Jl. Jend. Sudirman, Dukuh Atas', city: 'Jakarta Pusat', hubType: 'MrtStation', latitude: -6.2008, longitude: 106.8228, isCustom: false },
  { id: 'MRT_LBB', code: 'MRT_LBB', name: 'Stasiun MRT Lebak Bulus Grab', address: 'Jl. Lebak Bulus Raya, Cilandak', city: 'Jakarta Selatan', hubType: 'MrtStation', latitude: -6.2894, longitude: 106.7749, isCustom: false },
  { id: 'LRT_DKA', code: 'LRT_DKA', name: 'Stasiun LRT Dukuh Atas', address: 'Jl. Galunggung, Setiabudi', city: 'Jakarta Selatan', hubType: 'LrtStation', latitude: -6.2046, longitude: 106.8258, isCustom: false },

  // Jakarta & Bodetabek Intercity Hubs
  { id: 'SHT_SLP', code: 'SHT_SLP', name: 'Pool Shuttle Slipi (DayTrans / Cititrans)', address: 'Jl. Letjen S. Parman Kav. 62, Slipi', city: 'Jakarta Barat', hubType: 'ShuttlePool', latitude: -6.1912, longitude: 106.7972, isCustom: false },
  { id: 'SHT_SMG', code: 'SHT_SMG', name: 'Pool Shuttle Semanggi / Plaza Semanggi', address: 'Jl. Jend. Sudirman Kav. 50, Semanggi', city: 'Jakarta Selatan', hubType: 'ShuttlePool', latitude: -6.2206, longitude: 106.8143, isCustom: false },
  { id: 'SHT_FTW', code: 'SHT_FTW', name: 'Pool Shuttle Fatmawati / Lebak Bulus', address: 'Jl. RS Fatmawati Raya, Cilandak', city: 'Jakarta Selatan', hubType: 'ShuttlePool', latitude: -6.2916, longitude: 106.7955, isCustom: false },
  { id: 'SHT_DPK', code: 'SHT_DPK', name: 'Pool Shuttle Margonda Depok (Arnes / Baraya)', address: 'Jl. Margonda Raya, Beji, Depok', city: 'Depok', hubType: 'ShuttlePool', latitude: -6.3712, longitude: 106.8327, isCustom: false },
  { id: 'TRM_KPR', code: 'TRM_KPR', name: 'Terminal Bus Kampung Rambutan', address: 'Jl. TB Simatupang, Ciracas', city: 'Jakarta Timur', hubType: 'BusTerminal', latitude: -6.3095, longitude: 106.8824, isCustom: false },
  { id: 'TRM_PGB', code: 'TRM_PGB', name: 'Terminal Terpadu Pulo Gebang', address: 'Jl. Sejajar Sisi Tol Timur, Cakung', city: 'Jakarta Timur', hubType: 'BusTerminal', latitude: -6.2116, longitude: 106.9516, isCustom: false },
  { id: 'TRM_KLD', code: 'TRM_KLD', name: 'Terminal Bus Kalideres', address: 'Jl. Daan Mogot KM 16, Kalideres', city: 'Jakarta Barat', hubType: 'BusTerminal', latitude: -6.1544, longitude: 106.7052, isCustom: false },
  { id: 'KAI_PSE', code: 'KAI_PSE', name: 'Stasiun Pasar Senen (KAI Ekonomi)', address: 'Jl. Stasiun Senen No. 14, Senen', city: 'Jakarta Pusat', hubType: 'TrainStation', latitude: -6.1742, longitude: 106.8442, isCustom: false },
  { id: 'JKT', code: 'JKT', name: 'Stasiun Gambir (KAI Eksekutif)', address: 'Jl. Medan Merdeka Timur No. 1, Gambir', city: 'Jakarta Pusat', hubType: 'TrainStation', latitude: -6.1766, longitude: 106.8306, isCustom: false },
  { id: 'WHO_HLM', code: 'WHO_HLM', name: 'Stasiun Whoosh Halim (KCIC)', address: 'Jl. Akses Kereta Cepat, Makasar', city: 'Jakarta Timur', hubType: 'HighSpeedRail', latitude: -6.2458, longitude: 106.8856, isCustom: false },
  { id: 'CGK', code: 'CGK', name: 'Bandara Soekarno-Hatta (CGK)', address: 'Pajang, Benda, Tangerang', city: 'Tangerang', hubType: 'Airport', latitude: -6.1256, longitude: 106.6559, isCustom: false },

  // Bandung Raya, Jatinangor & West Java
  { id: 'SHT_JTN', code: 'SHT_JTN', name: 'Pool Shuttle Jatinangor (Depan Jatos)', address: 'Jl. Raya Jatinangor No. 150, Sumedang', city: 'Jatinangor', hubType: 'ShuttlePool', latitude: -6.9334, longitude: 107.7722, isCustom: false },
  { id: 'TRM_CLY', code: 'TRM_CLY', name: 'Pool Bus / Gerbang Tol Cileunyi', address: 'Jl. Raya Cileunyi, Kab. Bandung', city: 'Cileunyi', hubType: 'BusTerminal', latitude: -6.9397, longitude: 107.7525, isCustom: false },
  { id: 'KRL_RCK', code: 'KRL_RCK', name: 'Stasiun Rancaekek (Commuter Line)', address: 'Jl. Stasiun Rancaekek, Kab. Bandung', city: 'Rancaekek', hubType: 'KrlStation', latitude: -6.9598, longitude: 107.7568, isCustom: false },
  { id: 'KRL_CBR', code: 'KRL_CBR', name: 'Stasiun Cimekar (Commuter Line)', address: 'Cinunuk, Cileunyi, Kab. Bandung', city: 'Bandung Timur', hubType: 'KrlStation', latitude: -6.9422, longitude: 107.7176, isCustom: false },
  { id: 'WHO_TGL', code: 'WHO_TGL', name: 'Stasiun Whoosh Tegalluar Summarecon', address: 'Cibiru Hilir, Cileunyi, Kab. Bandung', city: 'Bandung Timur', hubType: 'HighSpeedRail', latitude: -6.9648, longitude: 107.7169, isCustom: false },
  { id: 'KAI_KAC', code: 'KAI_KAC', name: 'Stasiun Kiaracondong (KAI Ekonomi)', address: 'Jl. Stasiun Kiaracondong, Bandung', city: 'Bandung', hubType: 'TrainStation', latitude: -6.9250, longitude: 107.6468, isCustom: false },
  { id: 'TRM_CCH', code: 'TRM_CCH', name: 'Terminal Bus Cicaheum', address: 'Jl. A.H. Nasution, Kiaracondong', city: 'Bandung', hubType: 'BusTerminal', latitude: -6.9016, longitude: 107.6563, isCustom: false },
  { id: 'TRM_LWP', code: 'TRM_LWP', name: 'Terminal Bus Leuwipanjang', address: 'Jl. Soekarno-Hatta, Bojongloa', city: 'Bandung', hubType: 'BusTerminal', latitude: -6.9467, longitude: 107.5944, isCustom: false },
  { id: 'SHT_PST', code: 'SHT_PST', name: 'Pool Shuttle Pasteur (Cititrans / DayTrans)', address: 'Jl. Dr. Djunjunan (Pasteur), Bandung', city: 'Bandung', hubType: 'ShuttlePool', latitude: -6.8937, longitude: 107.5865, isCustom: false },
  { id: 'SHT_DU', code: 'SHT_DU', name: 'Pool Shuttle Dipatiukur (Cititrans / Jackal)', address: 'Jl. Dipati Ukur, Coblong, Bandung', city: 'Bandung', hubType: 'ShuttlePool', latitude: -6.8906, longitude: 107.6152, isCustom: false },
  { id: 'BDG', code: 'BDG', name: 'Stasiun Bandung (Hall)', address: 'Jl. Stasiun Barat, Kebon Jeruk', city: 'Bandung', hubType: 'TrainStation', latitude: -6.9126, longitude: 107.6024, isCustom: false },
  { id: 'KJT', code: 'KJT', name: 'Bandara Internasional Kertajati (KJT)', address: 'Kertajati, Majalengka, Jawa Barat', city: 'Majalengka', hubType: 'Airport', latitude: -6.6524, longitude: 108.1656, isCustom: false },
  { id: 'CRB', code: 'CRB', name: 'Stasiun Cirebon', address: 'Jl. Siliwangi, Kejaksan, Cirebon', city: 'Cirebon', hubType: 'TrainStation', latitude: -6.7056, longitude: 108.5554, isCustom: false },

  // Central Java & DIY
  { id: 'SMG', code: 'SMG', name: 'Stasiun Semarang Tawang', address: 'Jl. Taman Tawang No. 1, Semarang Utara', city: 'Semarang', hubType: 'TrainStation', latitude: -6.9643, longitude: 110.4278, isCustom: false },
  { id: 'YOG', code: 'YOG', name: 'Stasiun Yogyakarta (Tugu)', address: 'Jl. Margo Utomo, Gedong Tengen', city: 'Yogyakarta', hubType: 'TrainStation', latitude: -7.7892, longitude: 110.3635, isCustom: false },
  { id: 'KAI_LPN', code: 'KAI_LPN', name: 'Stasiun Lempuyangan (KAI Ekonomi)', address: 'Jl. Lempuyangan, Danurejan, Yogyakarta', city: 'Yogyakarta', hubType: 'TrainStation', latitude: -7.7904, longitude: 110.3755, isCustom: false },
  { id: 'TRM_GIW', code: 'TRM_GIW', name: 'Terminal Bus Giwangan', address: 'Jl. Imogiri Timur, Umbulharjo', city: 'Yogyakarta', hubType: 'BusTerminal', latitude: -7.8342, longitude: 110.3924, isCustom: false },
  { id: 'YIA', code: 'YIA', name: 'Bandara Internasional Yogyakarta (YIA)', address: 'Temon, Kulon Progo, DIY', city: 'Kulon Progo', hubType: 'Airport', latitude: -7.9056, longitude: 110.0581, isCustom: false },
  { id: 'SLO', code: 'SLO', name: 'Stasiun Solo Balapan', address: 'Jl. Wolter Monginsidi, Banjarsari', city: 'Surakarta', hubType: 'TrainStation', latitude: -7.5572, longitude: 110.8214, isCustom: false },

  // East Java, Bali, Karimunjawa, Nusa Penida, Lombok & Sunda Strait
  { id: 'PRT_JPR', code: 'PRT_JPR', name: 'Pelabuhan Kartini Jepara', address: 'Bulu, Jepara, Jawa Tengah', city: 'Jepara', hubType: 'FerryPort', latitude: -6.5892, longitude: 110.6542, isCustom: false },
  { id: 'PRT_KMJ', code: 'PRT_KMJ', name: 'Pelabuhan Karimunjawa', address: 'Karimunjawa, Jepara, Jawa Tengah', city: 'Karimunjawa', hubType: 'FerryPort', latitude: -5.8819, longitude: 110.4357, isCustom: false },
  { id: 'PRT_MRK', code: 'PRT_MRK', name: 'Pelabuhan Merak (ASDP)', address: 'Tamansari, Pulomerak, Banten', city: 'Cilegon', hubType: 'FerryPort', latitude: -5.9306, longitude: 105.9936, isCustom: false },
  { id: 'PRT_BKH', code: 'PRT_BKH', name: 'Pelabuhan Bakauheni (ASDP)', address: 'Bakauheni, Lampung Selatan', city: 'Lampung Selatan', hubType: 'FerryPort', latitude: -5.8691, longitude: 105.7524, isCustom: false },
  { id: 'BDL', code: 'BDL', name: 'Terminal Rajabasa / Bandar Lampung', address: 'Jl. Z.A. Pagar Alam, Rajabasa', city: 'Bandar Lampung', hubType: 'BusTerminal', latitude: -5.3752, longitude: 105.2392, isCustom: false },
  { id: 'SBY', code: 'SBY', name: 'Stasiun Surabaya Gubeng', address: 'Jl. Gubeng Masjid, Tambaksari', city: 'Surabaya', hubType: 'TrainStation', latitude: -7.2654, longitude: 112.7520, isCustom: false },
  { id: 'TRM_BGS', code: 'TRM_BGS', name: 'Terminal Bus Purabaya (Bungurasih)', address: 'Jl. Letjen Sutoyo, Waru, Sidoarjo', city: 'Surabaya', hubType: 'BusTerminal', latitude: -7.3511, longitude: 112.7250, isCustom: false },
  { id: 'SUB', code: 'SUB', name: 'Bandara Internasional Juanda (SUB)', address: 'Jl. Ir. H. Juanda, Sedati, Sidoarjo', city: 'Surabaya', hubType: 'Airport', latitude: -7.3798, longitude: 112.7868, isCustom: false },
  { id: 'MLG', code: 'MLG', name: 'Stasiun Malang Kota Baru', address: 'Jl. Trunojoyo No. 10, Klojen', city: 'Malang', hubType: 'TrainStation', latitude: -7.9774, longitude: 112.6370, isCustom: false },
  { id: 'BWI', code: 'BWI', name: 'Stasiun & Pelabuhan Ketapang', address: 'Jl. Gatot Subroto, Kalipuro', city: 'Banyuwangi', hubType: 'FerryPort', latitude: -8.1436, longitude: 114.3925, isCustom: false },
  { id: 'GLM', code: 'GLM', name: 'Pelabuhan & Terminal Gilimanuk', address: 'Gilimanuk, Melaya, Jembrana', city: 'Jembrana', hubType: 'FerryPort', latitude: -8.1620, longitude: 114.4360, isCustom: false },
  { id: 'DPS', code: 'DPS', name: 'Terminal Bus Mengwi (Denpasar)', address: 'Jl. Raya Mengwi, Badung', city: 'Denpasar', hubType: 'BusTerminal', latitude: -8.5453, longitude: 115.1778, isCustom: false },
  { id: 'NGU', code: 'NGU', name: 'Bandara I Gusti Ngurah Rai (DPS)', address: 'Jl. Raya Gusti Ngurah Rai, Tuban, Badung', city: 'Badung', hubType: 'Airport', latitude: -8.7482, longitude: 115.1672, isCustom: false },
  { id: 'PRT_SNR', code: 'PRT_SNR', name: 'Pelabuhan Sanur (Fast Boat)', address: 'Jl. Matahari Terbit, Sanur', city: 'Denpasar', hubType: 'FerryPort', latitude: -8.6745, longitude: 115.2633, isCustom: false },
  { id: 'PRT_NPD', code: 'PRT_NPD', name: 'Pelabuhan Banjar Nyuh (Nusa Penida)', address: 'Toyapakeh, Nusa Penida, Klungkung', city: 'Nusa Penida', hubType: 'FerryPort', latitude: -8.6806, longitude: 115.4906, isCustom: false },
  { id: 'PRT_PDB', code: 'PRT_PDB', name: 'Pelabuhan Padangbai (Bali)', address: 'Padangbai, Manggis, Karangasem', city: 'Karangasem', hubType: 'FerryPort', latitude: -8.5327, longitude: 115.5091, isCustom: false },
  { id: 'PRT_LMB', code: 'PRT_LMB', name: 'Pelabuhan Lembar (Lombok)', address: 'Lembar, Lombok Barat, NTB', city: 'Lombok Barat', hubType: 'FerryPort', latitude: -8.7327, longitude: 116.0748, isCustom: false },
  { id: 'LOP', code: 'LOP', name: 'Bandara Internasional Lombok (LOP)', address: 'Pujut, Lombok Tengah, NTB', city: 'Lombok Tengah', hubType: 'Airport', latitude: -8.7573, longitude: 116.2767, isCustom: false },
];

interface RawEdge {
  from: string;
  to: string;
  mode: TransportMode;
  fare: number;
  minutes: number;
  quality: DataQuality;
  note: string;
  fareSystem?: string;
  contFare?: number;
}

const RAW_EDGES: RawEdge[] = [
  // TransJakarta (Integrated flat Rp 3.500)
  { from: 'TJ_SLP', to: 'TJ_SMG', mode: 'TransJakarta', fareSystem: 'TJ', fare: 3500, contFare: 0, minutes: 18, quality: 'Verified', note: 'Koridor 9 (Pluit–Pinang Ranti)' },
  { from: 'TJ_SMG', to: 'TJ_CWG', mode: 'TransJakarta', fareSystem: 'TJ', fare: 3500, contFare: 0, minutes: 24, quality: 'Verified', note: 'Koridor 9 via Gatot Subroto' },
  { from: 'TJ_CWG', to: 'TRM_KPR', mode: 'TransJakarta', fareSystem: 'TJ', fare: 3500, contFare: 0, minutes: 22, quality: 'Verified', note: 'Koridor 7 (Kampung Rambutan)' },
  { from: 'TJ_CWG', to: 'WHO_HLM', mode: 'TransJakarta', fareSystem: 'TJ', fare: 3500, contFare: 0, minutes: 14, quality: 'Verified', note: 'Koridor 7W (Cawang–Halim)' },
  { from: 'TJ_SLP', to: 'JKT', mode: 'TransJakarta', fareSystem: 'TJ', fare: 3500, contFare: 0, minutes: 30, quality: 'Verified', note: 'Koridor 9 → 1A/2 via Harmoni' },
  { from: 'TJ_SLP', to: 'KAI_PSE', mode: 'TransJakarta', fareSystem: 'TJ', fare: 3500, contFare: 0, minutes: 36, quality: 'Verified', note: 'Koridor 9 → 2 via Senen' },

  // Interchanges
  { from: 'TJ_SMG', to: 'SHT_SMG', mode: 'Walk', fare: 0, minutes: 4, quality: 'Verified', note: 'Jalan kaki 250m ke Plaza Semanggi' },
  { from: 'KRL_SUD', to: 'MRT_DKA', mode: 'Walk', fare: 0, minutes: 4, quality: 'Verified', note: 'Terowongan Kendal Dukuh Atas (250m)' },
  { from: 'MRT_DKA', to: 'LRT_DKA', mode: 'Walk', fare: 0, minutes: 7, quality: 'Verified', note: 'JPO Integrasi Dukuh Atas (500m)' },
  { from: 'KRL_SUD', to: 'LRT_DKA', mode: 'Walk', fare: 0, minutes: 7, quality: 'Verified', note: 'JPO Integrasi Dukuh Atas (500m)' },
  { from: 'KAI_LPN', to: 'YOG', mode: 'Walk', fare: 0, minutes: 18, quality: 'Verified', note: 'Jalan kaki 1,4 km (Lempuyangan–Tugu)' },

  // MRT Jakarta (Integrated single-line)
  { from: 'MRT_LBB', to: 'MRT_BLM', mode: 'MRT', fareSystem: 'MRT', fare: 7000, contFare: 4000, minutes: 13, quality: 'Verified', note: 'MRT Lin Utara–Selatan' },
  { from: 'MRT_BLM', to: 'MRT_SNY', mode: 'MRT', fareSystem: 'MRT', fare: 5000, contFare: 2000, minutes: 6, quality: 'Verified', note: 'MRT Lin Utara–Selatan' },
  { from: 'MRT_SNY', to: 'MRT_DKA', mode: 'MRT', fareSystem: 'MRT', fare: 5000, contFare: 2000, minutes: 8, quality: 'Verified', note: 'MRT Lin Utara–Selatan' },

  // Jakarta KRL + KA Bandara + LRT
  { from: 'KRL_PLM', to: 'KRL_SUD', mode: 'KRL', fareSystem: 'KRL', fare: 3000, contFare: 0, minutes: 18, quality: 'Verified', note: 'KRL Rangkasbitung → Tanah Abang → Sudirman' },
  { from: 'KRL_UI', to: 'KRL_SUD', mode: 'KRL', fareSystem: 'KRL', fare: 4000, contFare: 1000, minutes: 34, quality: 'Verified', note: 'KRL Lin Bogor (UI → Manggarai → Sudirman)' },
  { from: 'KRL_SUD', to: 'KAI_PSE', mode: 'KRL', fareSystem: 'KRL', fare: 3000, contFare: 0, minutes: 24, quality: 'Verified', note: 'KRL Lin Lingkar (Sudirman–Pasar Senen)' },
  { from: 'KRL_SUD', to: 'CGK', mode: 'Train', fare: 70000, minutes: 48, quality: 'Verified', note: 'KA Bandara Soekarno-Hatta (BNI City–CGK)' },
  { from: 'LRT_DKA', to: 'WHO_HLM', mode: 'LRT', fare: 12000, minutes: 22, quality: 'Verified', note: 'LRT Jabodebek Lin Bekasi (Dukuh Atas–Halim)' },

  // Bandung Raya Urban Transit (Commuter Line Bandung Raya flat Rp 5.000 + local feeders)
  { from: 'KRL_RCK', to: 'KRL_CBR', mode: 'KRL', fareSystem: 'CL_BDG', fare: 5000, contFare: 0, minutes: 8, quality: 'Verified', note: 'Commuter Line Bandung Raya (Rancaekek–Cimekar)' },
  { from: 'KRL_CBR', to: 'KAI_KAC', mode: 'KRL', fareSystem: 'CL_BDG', fare: 5000, contFare: 0, minutes: 14, quality: 'Verified', note: 'Commuter Line Bandung Raya (Cimekar–Kiaracondong)' },
  { from: 'KAI_KAC', to: 'BDG', mode: 'KRL', fareSystem: 'CL_BDG', fare: 5000, contFare: 0, minutes: 12, quality: 'Verified', note: 'Commuter Line Bandung Raya (Kiaracondong–Bandung)' },
  { from: 'KRL_CBR', to: 'WHO_TGL', mode: 'Shuttle', fare: 15000, minutes: 12, quality: 'Estimated', note: 'Feeder DAMRI Cimekar–Whoosh Tegalluar' },
  { from: 'TRM_CLY', to: 'SHT_JTN', mode: 'Bus', fare: 5000, minutes: 15, quality: 'Estimated', note: 'Angkot Cileunyi–Jatinangor' },
  { from: 'TRM_CLY', to: 'TRM_CCH', mode: 'Bus', fare: 5000, minutes: 32, quality: 'Verified', note: 'Trans Metro Pasundan / DAMRI Cileunyi–Cicaheum' },
  { from: 'TRM_CLY', to: 'KAI_KAC', mode: 'Bus', fare: 10000, minutes: 30, quality: 'Estimated', note: 'Angkot / DAMRI Cileunyi–Kiaracondong' },
  { from: 'SHT_PST', to: 'BDG', mode: 'Ojek', fare: 18000, minutes: 18, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 4,2 km' },
  { from: 'SHT_DU', to: 'BDG', mode: 'Ojek', fare: 17000, minutes: 16, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 3,8 km' },
  { from: 'SHT_JTN', to: 'KJT', mode: 'Shuttle', fare: 80000, minutes: 65, quality: 'Estimated', note: 'DAMRI / Cititrans Tol Cisumdawu (Jatinangor–Kertajati)' },
  { from: 'SHT_PST', to: 'KJT', mode: 'Shuttle', fare: 90000, minutes: 85, quality: 'Estimated', note: 'DAMRI / Cititrans Tol Cisumdawu (Bandung–Kertajati)' },

  // Jakarta & Bodetabek <-> Jatinangor / Bandung
  { from: 'SHT_SLP', to: 'SHT_JTN', mode: 'Shuttle', fare: 115000, minutes: 195, quality: 'Estimated', note: 'DayTrans / Cititrans Slipi–Jatinangor' },
  { from: 'SHT_SMG', to: 'SHT_JTN', mode: 'Shuttle', fare: 120000, minutes: 190, quality: 'Estimated', note: 'Cititrans / Bhinneka Semanggi–Jatinangor' },
  { from: 'SHT_FTW', to: 'SHT_JTN', mode: 'Shuttle', fare: 125000, minutes: 185, quality: 'Estimated', note: 'Cititrans Fatmawati–Jatinangor' },
  { from: 'SHT_DPK', to: 'SHT_JTN', mode: 'Shuttle', fare: 110000, minutes: 185, quality: 'Estimated', note: 'Arnes / Baraya Margonda–Jatinangor' },
  { from: 'SHT_SLP', to: 'SHT_PST', mode: 'Shuttle', fare: 110000, minutes: 165, quality: 'Estimated', note: 'DayTrans / Pasteur Trans Slipi–Pasteur' },
  { from: 'SHT_SLP', to: 'SHT_DU', mode: 'Shuttle', fare: 120000, minutes: 175, quality: 'Estimated', note: 'Cititrans / Jackal Slipi–Dipatiukur' },
  { from: 'SHT_SMG', to: 'SHT_PST', mode: 'Shuttle', fare: 115000, minutes: 160, quality: 'Estimated', note: 'Cititrans Semanggi–Pasteur' },
  { from: 'SHT_SMG', to: 'SHT_DU', mode: 'Shuttle', fare: 125000, minutes: 170, quality: 'Estimated', note: 'Cititrans Semanggi–Dipatiukur' },
  { from: 'SHT_DPK', to: 'SHT_PST', mode: 'Shuttle', fare: 105000, minutes: 170, quality: 'Estimated', note: 'Arnes / Baraya Margonda–Pasteur' },
  { from: 'TRM_KPR', to: 'TRM_CLY', mode: 'Bus', fare: 60000, minutes: 195, quality: 'Verified', note: 'Bus Primajasa AC (Kp. Rambutan–Cileunyi)' },
  { from: 'TRM_KLD', to: 'TRM_CLY', mode: 'Bus', fare: 65000, minutes: 220, quality: 'Estimated', note: 'Bus Primajasa / MGI (Kalideres–Cileunyi)' },
  { from: 'TRM_KPR', to: 'TRM_LWP', mode: 'Bus', fare: 65000, minutes: 185, quality: 'Verified', note: 'Bus Primajasa AC (Kp. Rambutan–Leuwipanjang)' },
  { from: 'WHO_HLM', to: 'WHO_TGL', mode: 'Whoosh', fare: 200000, minutes: 46, quality: 'Verified', note: 'KCIC Whoosh Premium Economy (Halim–Tegalluar)' },
  { from: 'JKT', to: 'BDG', mode: 'Train', fare: 150000, minutes: 175, quality: 'Verified', note: 'KA Parahyangan (Gambir–Bandung)' },

  // Bandung / Cileunyi <-> Central & East Java + Bali (Direct Eastbound Corridors)
  { from: 'KAI_KAC', to: 'KAI_LPN', mode: 'Train', fare: 84000, minutes: 435, quality: 'Verified', note: 'KA Kahuripan / Pasundan PSO (Kiaracondong–Lempuyangan)' },
  { from: 'KAI_KAC', to: 'SLO', mode: 'Train', fare: 84000, minutes: 485, quality: 'Verified', note: 'KA Kahuripan / Pasundan (Kiaracondong–Solo)' },
  { from: 'KAI_KAC', to: 'SBY', mode: 'Train', fare: 94000, minutes: 690, quality: 'Verified', note: 'KA Pasundan PSO (Kiaracondong–Surabaya Gubeng)' },
  { from: 'KAI_KAC', to: 'MLG', mode: 'Train', fare: 240000, minutes: 745, quality: 'Verified', note: 'KA Malabar Ekonomi (Kiaracondong–Malang)' },
  { from: 'BDG', to: 'YOG', mode: 'Train', fare: 220000, minutes: 390, quality: 'Verified', note: 'KA Lodaya / Argo Wilis (Bandung–Yogyakarta Tugu)' },
  { from: 'BDG', to: 'SLO', mode: 'Train', fare: 240000, minutes: 440, quality: 'Verified', note: 'KA Lodaya / Argo Wilis (Bandung–Solo Balapan)' },
  { from: 'BDG', to: 'SMG', mode: 'Train', fare: 185000, minutes: 410, quality: 'Verified', note: 'KA Harina / Ciremai (Bandung–Semarang Tawang)' },
  { from: 'BDG', to: 'SBY', mode: 'Train', fare: 390000, minutes: 615, quality: 'Verified', note: 'KA Argo Wilis / Turangga (Bandung–Surabaya)' },
  { from: 'BDG', to: 'CRB', mode: 'Train', fare: 115000, minutes: 225, quality: 'Verified', note: 'KA Ciremai / Harina (Bandung–Cirebon)' },
  { from: 'TRM_CLY', to: 'TRM_GIW', mode: 'Bus', fare: 145000, minutes: 510, quality: 'Estimated', note: 'Bus AKAP Budiman / Sugeng Rahayu (Cileunyi–Giwangan)' },
  { from: 'TRM_CLY', to: 'TRM_BGS', mode: 'Bus', fare: 250000, minutes: 750, quality: 'Estimated', note: 'Bus AKAP Sugeng Rahayu / Eka (Cileunyi–Purabaya)' },
  { from: 'TRM_CCH', to: 'TRM_GIW', mode: 'Bus', fare: 150000, minutes: 540, quality: 'Estimated', note: 'Bus AKAP Budiman / Pahala Kencana (Cicaheum–Giwangan)' },
  { from: 'TRM_CCH', to: 'DPS', mode: 'Bus', fare: 460000, minutes: 1320, quality: 'Estimated', note: 'Bus AKAP Gunung Harta / Pahala Kencana (Bandung–Bali)' },

  // Yogyakarta / Solo Urban & Airport Rail
  { from: 'KAI_LPN', to: 'YOG', mode: 'KRL', fareSystem: 'KRL_YOG', fare: 8000, contFare: 0, minutes: 5, quality: 'Verified', note: 'KRL Jogja–Solo (Lempuyangan–Tugu)' },
  { from: 'KAI_LPN', to: 'SLO', mode: 'KRL', fareSystem: 'KRL_YOG', fare: 8000, contFare: 0, minutes: 62, quality: 'Verified', note: 'KRL Jogja–Solo (Lempuyangan–Solo Balapan)' },
  { from: 'YOG', to: 'YIA', mode: 'Train', fare: 20000, minutes: 39, quality: 'Verified', note: 'KA Bandara YIA Reguler (Tugu–YIA)' },

  // Jakarta / Cirebon / Central & East Java <-> Bali
  { from: 'KAI_PSE', to: 'CRB', mode: 'Train', fare: 85000, minutes: 175, quality: 'Verified', note: 'KA Tegal Bahari / Airlangga (Pasar Senen–Cirebon)' },
  { from: 'JKT', to: 'CRB', mode: 'Train', fare: 185000, minutes: 160, quality: 'Verified', note: 'KA Argo Cheribon (Gambir–Cirebon)' },
  { from: 'CRB', to: 'SMG', mode: 'Train', fare: 95000, minutes: 190, quality: 'Verified', note: 'KA Kaligung / Ciremai (Cirebon–Semarang)' },
  { from: 'KAI_PSE', to: 'SBY', mode: 'Train', fare: 150000, minutes: 660, quality: 'Verified', note: 'KA Jayakarta / Airlangga (Pasar Senen–Surabaya)' },
  { from: 'KAI_PSE', to: 'KAI_LPN', mode: 'Train', fare: 74000, minutes: 465, quality: 'Verified', note: 'KA Bengawan PSO (Pasar Senen–Lempuyangan)' },
  { from: 'KAI_PSE', to: 'YOG', mode: 'Train', fare: 135000, minutes: 450, quality: 'Verified', note: 'KA Progo / Bogowonto (Pasar Senen–Yogyakarta)' },
  { from: 'KAI_PSE', to: 'SMG', mode: 'Train', fare: 115000, minutes: 345, quality: 'Verified', note: 'KA Airlangga / Tawang Jaya' },
  { from: 'JKT', to: 'YOG', mode: 'Train', fare: 390000, minutes: 390, quality: 'Verified', note: 'KA Taksaka Eksekutif' },
  { from: 'JKT', to: 'SBY', mode: 'Train', fare: 540000, minutes: 495, quality: 'Verified', note: 'KA Argo Bromo Anggrek / Bima' },
  { from: 'SMG', to: 'SBY', mode: 'Train', fare: 105000, minutes: 245, quality: 'Verified', note: 'KA Ambarawa / Dharmawangsa' },
  { from: 'SMG', to: 'SLO', mode: 'Train', fare: 75000, minutes: 135, quality: 'Verified', note: 'KA Joglosemarkerto (Semarang–Solo)' },
  { from: 'KAI_LPN', to: 'SBY', mode: 'Train', fare: 88000, minutes: 285, quality: 'Verified', note: 'KA Sri Tanjung / Logawa (Lempuyangan–Surabaya)' },
  { from: 'KAI_LPN', to: 'BWI', mode: 'Train', fare: 88000, minutes: 750, quality: 'Verified', note: 'KA Sri Tanjung PSO (Lempuyangan–Ketapang)' },
  { from: 'YOG', to: 'SBY', mode: 'Train', fare: 195000, minutes: 240, quality: 'Verified', note: 'KA Sancaka (Yogyakarta–Surabaya Gubeng)' },
  { from: 'SLO', to: 'SBY', mode: 'Train', fare: 88000, minutes: 205, quality: 'Verified', note: 'KA Sri Tanjung / Sancaka (Solo–Surabaya)' },
  { from: 'SBY', to: 'BWI', mode: 'Train', fare: 88000, minutes: 360, quality: 'Verified', note: 'KA Sri Tanjung / Probowangi' },
  { from: 'SBY', to: 'MLG', mode: 'Train', fare: 35000, minutes: 120, quality: 'Verified', note: 'Commuter Line Penataran' },
  { from: 'MLG', to: 'BWI', mode: 'Train', fare: 62000, minutes: 410, quality: 'Verified', note: 'KA Tawang Alun' },
  { from: 'BWI', to: 'GLM', mode: 'Ferry', fare: 10600, minutes: 45, quality: 'Verified', note: 'ASDP Ferizy Ketapang–Gilimanuk' },
  { from: 'GLM', to: 'DPS', mode: 'Bus', fare: 60000, minutes: 225, quality: 'Estimated', note: 'Bus AKDP Gilimanuk–Terminal Mengwi' },
  { from: 'TRM_PGB', to: 'DPS', mode: 'Bus', fare: 540000, minutes: 1440, quality: 'Estimated', note: 'Bus AKAP Gunung Harta / Pahala Kencana' },
  { from: 'TRM_KPR', to: 'TRM_GIW', mode: 'Bus', fare: 210000, minutes: 540, quality: 'Estimated', note: 'Bus AKAP Eksekutif (Kp. Rambutan–Giwangan)' },
  { from: 'TRM_BGS', to: 'DPS', mode: 'Bus', fare: 215000, minutes: 660, quality: 'Estimated', note: 'Bus Malam Purabaya–Terminal Mengwi' },
  { from: 'SBY', to: 'TRM_BGS', mode: 'Ojek', fare: 26000, minutes: 28, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 10,5 km' },
  { from: 'SBY', to: 'SUB', mode: 'Ojek', fare: 42000, minutes: 38, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 17 km' },
  { from: 'TRM_GIW', to: 'YOG', mode: 'Ojek', fare: 24000, minutes: 20, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 6,5 km' },
  { from: 'TRM_GIW', to: 'KAI_LPN', mode: 'Ojek', fare: 22000, minutes: 18, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 5,8 km' },

  // Domestic Flights & Inter-Island Ferries
  { from: 'SMG', to: 'PRT_JPR', mode: 'Shuttle', fare: 55000, minutes: 125, quality: 'Estimated', note: 'Travel / Bus Semarang–Pelabuhan Kartini Jepara' },
  { from: 'PRT_JPR', to: 'PRT_KMJ', mode: 'Ferry', fare: 105000, minutes: 270, quality: 'Verified', note: 'KMP Siginjai ASDP (Jepara–Karimunjawa)' },
  { from: 'PRT_JPR', to: 'PRT_KMJ', mode: 'Ferry', fare: 200000, minutes: 120, quality: 'Verified', note: 'Kapal Cepat Express Bahari (Jepara–Karimunjawa)' },
  { from: 'TRM_KLD', to: 'PRT_MRK', mode: 'Bus', fare: 40000, minutes: 120, quality: 'Estimated', note: 'Bus AKAP Kalideres–Pelabuhan Merak' },
  { from: 'PRT_MRK', to: 'PRT_BKH', mode: 'Ferry', fare: 22700, minutes: 135, quality: 'Verified', note: 'ASDP Ferizy Reguler (Merak–Bakauheni)' },
  { from: 'PRT_BKH', to: 'BDL', mode: 'Bus', fare: 45000, minutes: 105, quality: 'Estimated', note: 'Bus Trans Sumatra / DAMRI (Bakauheni–Bandar Lampung)' },
  { from: 'DPS', to: 'PRT_SNR', mode: 'Ojek', fare: 38000, minutes: 40, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 18 km Mengwi–Sanur' },
  { from: 'NGU', to: 'PRT_SNR', mode: 'Ojek', fare: 36000, minutes: 35, quality: 'Estimated', note: 'Est. GoRide / GrabBike · 16 km Bandara–Sanur' },
  { from: 'PRT_SNR', to: 'PRT_NPD', mode: 'Ferry', fare: 125000, minutes: 45, quality: 'Estimated', note: 'Fast Boat Sanur–Banjar Nyuh Nusa Penida' },
  { from: 'PRT_SNR', to: 'PRT_PDB', mode: 'Shuttle', fare: 85000, minutes: 75, quality: 'Estimated', note: 'Shuttle / Travel Sanur–Pelabuhan Padangbai' },
  { from: 'PRT_PDB', to: 'PRT_LMB', mode: 'Ferry', fare: 65000, minutes: 270, quality: 'Verified', note: 'ASDP Ferizy Padangbai–Lembar Lombok' },
  { from: 'PRT_LMB', to: 'LOP', mode: 'Shuttle', fare: 75000, minutes: 55, quality: 'Estimated', note: 'DAMRI / Travel Lembar–Bandara Lombok' },
  { from: 'CGK', to: 'YIA', mode: 'Flight', fare: 820000, minutes: 75, quality: 'Estimated', note: 'Penerbangan langsung CGK–YIA' },
  { from: 'CGK', to: 'SUB', mode: 'Flight', fare: 880000, minutes: 90, quality: 'Estimated', note: 'Penerbangan langsung CGK–SUB' },
  { from: 'CGK', to: 'NGU', mode: 'Flight', fare: 1180000, minutes: 115, quality: 'Estimated', note: 'Penerbangan langsung CGK–DPS' },
  { from: 'CGK', to: 'LOP', mode: 'Flight', fare: 1250000, minutes: 120, quality: 'Estimated', note: 'Penerbangan langsung CGK–LOP (Lombok)' },
  { from: 'KJT', to: 'SUB', mode: 'Flight', fare: 890000, minutes: 85, quality: 'Estimated', note: 'Penerbangan langsung KJT–SUB' },
  { from: 'KJT', to: 'NGU', mode: 'Flight', fare: 980000, minutes: 95, quality: 'Estimated', note: 'Penerbangan langsung KJT–DPS' },
  { from: 'YIA', to: 'NGU', mode: 'Flight', fare: 850000, minutes: 80, quality: 'Estimated', note: 'Penerbangan langsung YIA–DPS' },
  { from: 'SUB', to: 'NGU', mode: 'Flight', fare: 620000, minutes: 60, quality: 'Estimated', note: 'Penerbangan langsung SUB–DPS' },
  { from: 'SUB', to: 'LOP', mode: 'Flight', fare: 720000, minutes: 65, quality: 'Estimated', note: 'Penerbangan langsung SUB–LOP' },
  { from: 'NGU', to: 'LOP', mode: 'Flight', fare: 480000, minutes: 35, quality: 'Estimated', note: 'Penerbangan langsung DPS–LOP' },
  { from: 'NGU', to: 'DPS', mode: 'Bus', fare: 20000, minutes: 70, quality: 'Verified', note: 'Trans Metro Dewata (Bandara–Mengwi)' },
];

export const PREVIEW_CONNECTIONS: JourneyLeg[] = RAW_EDGES.flatMap((c) => [
  {
    fromPlaceId: c.from,
    toPlaceId: c.to,
    mode: c.mode,
    fareSystem: c.fareSystem ?? null,
    fareRupiah: c.fare,
    continuationFareRupiah: c.contFare ?? c.fare,
    minutes: c.minutes,
    boardingBufferMinutes: 0,
    fareQuality: c.quality,
    note: c.note,
  },
  {
    fromPlaceId: c.to,
    toPlaceId: c.from,
    mode: c.mode,
    fareSystem: c.fareSystem ?? null,
    fareRupiah: c.fare,
    continuationFareRupiah: c.contFare ?? c.fare,
    minutes: c.minutes,
    boardingBufferMinutes: 0,
    fareQuality: c.quality,
    note: c.note,
  },
]);
