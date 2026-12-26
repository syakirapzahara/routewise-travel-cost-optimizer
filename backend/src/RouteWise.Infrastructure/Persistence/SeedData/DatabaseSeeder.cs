using Microsoft.EntityFrameworkCore;
using RouteWise.Core.Domain;
using RouteWise.Infrastructure.Persistence.Entities;

namespace RouteWise.Infrastructure.Persistence.SeedData;

/// <summary>
/// Seeds the Indonesian typed multimodal hub network (urban MRT/KRL/LRT/TransJakarta/Commuter Line,
/// intercity Shuttle pools, Bus terminals, Whoosh HSR, KAI Ekonomi & Eksekutif stations, Ferry ports, Airports).
/// </summary>
public static class DatabaseSeeder
{
    public static async Task SeedAsync(RouteWiseDbContext db, CancellationToken ct = default)
    {
        await db.Database.EnsureCreatedAsync(ct);

        if (await db.Places.AnyAsync(ct))
            return;

        var places = new[]
        {
            // Jakarta Urban Transit
            P("TJ_SLP",  "Halte TransJakarta Slipi Kemanggisan", "Jakarta Barat",   "Jl. Letjen S. Parman, Palmerah",     HubType.TransJakartaStop, -6.2016, 106.7997),
            P("TJ_SMG",  "Halte TransJakarta Semanggi",          "Jakarta Selatan", "Jl. Jend. Sudirman, Semanggi",       HubType.TransJakartaStop, -6.2216, 106.8136),
            P("TJ_CWG",  "Halte TransJakarta Cawang Sentral",    "Jakarta Timur",   "Jl. Mayjen Sutoyo, Cawang",          HubType.TransJakartaStop, -6.2504, 106.8732),
            P("KRL_PLM", "Stasiun KRL Palmerah",                 "Jakarta Pusat",   "Jl. Tentara Pelajar, Tanah Abang",   HubType.KrlStation,       -6.2072, 106.7975),
            P("KRL_SUD", "Stasiun BNI City / Sudirman",          "Jakarta Pusat",   "Jl. Tanjung Karang, Dukuh Atas",     HubType.KrlStation,       -6.2007, 106.8188),
            P("KRL_UI",  "Stasiun KRL Universitas Indonesia",    "Depok",           "Pondok Cina, Beji, Depok",           HubType.KrlStation,       -6.3606, 106.8318),
            P("MRT_BLM", "Stasiun MRT Blok M BCA",               "Jakarta Selatan", "Jl. Panglima Polim, Kebayoran Baru", HubType.MrtStation,       -6.2445, 106.7981),
            P("MRT_SNY", "Stasiun MRT Senayan Mastercard",       "Jakarta Selatan", "Jl. Jend. Sudirman, Senayan",        HubType.MrtStation,       -6.2267, 106.8025),
            P("MRT_DKA", "Stasiun MRT Dukuh Atas BNI",           "Jakarta Pusat",   "Jl. Jend. Sudirman, Dukuh Atas",     HubType.MrtStation,       -6.2008, 106.8228),
            P("MRT_LBB", "Stasiun MRT Lebak Bulus Grab",         "Jakarta Selatan", "Jl. Lebak Bulus Raya, Cilandak",     HubType.MrtStation,       -6.2894, 106.7749),
            P("LRT_DKA", "Stasiun LRT Dukuh Atas",               "Jakarta Selatan", "Jl. Galunggung, Setiabudi",          HubType.LrtStation,       -6.2046, 106.8258),

            // Jakarta & Bodetabek Intercity Hubs
            P("SHT_SLP", "Pool Shuttle Slipi (DayTrans / Cititrans)", "Jakarta Barat",   "Jl. Letjen S. Parman Kav. 62",    HubType.ShuttlePool,   -6.1912, 106.7972),
            P("SHT_SMG", "Pool Shuttle Semanggi / Plaza Semanggi",    "Jakarta Selatan", "Jl. Jend. Sudirman Kav. 50",      HubType.ShuttlePool,   -6.2206, 106.8143),
            P("SHT_FTW", "Pool Shuttle Fatmawati / Lebak Bulus",      "Jakarta Selatan", "Jl. RS Fatmawati Raya",           HubType.ShuttlePool,   -6.2916, 106.7955),
            P("SHT_DPK", "Pool Shuttle Margonda Depok (Arnes / Baraya)","Depok",         "Jl. Margonda Raya, Beji",         HubType.ShuttlePool,   -6.3712, 106.8327),
            P("TRM_KPR", "Terminal Bus Kampung Rambutan",             "Jakarta Timur",   "Jl. TB Simatupang, Ciracas",      HubType.BusTerminal,   -6.3095, 106.8824),
            P("TRM_PGB", "Terminal Terpadu Pulo Gebang",              "Jakarta Timur",   "Jl. Sejajar Sisi Tol Timur",      HubType.BusTerminal,   -6.2116, 106.9516),
            P("TRM_KLD", "Terminal Bus Kalideres",                    "Jakarta Barat",   "Jl. Daan Mogot KM 16",            HubType.BusTerminal,   -6.1544, 106.7052),
            P("KAI_PSE", "Stasiun Pasar Senen (KAI Ekonomi)",         "Jakarta Pusat",   "Jl. Stasiun Senen No. 14",        HubType.TrainStation,  -6.1742, 106.8442),
            P("JKT",     "Stasiun Gambir (KAI Eksekutif)",            "Jakarta Pusat",   "Jl. Medan Merdeka Timur No. 1",   HubType.TrainStation,  -6.1766, 106.8306),
            P("WHO_HLM", "Stasiun Whoosh Halim (KCIC)",               "Jakarta Timur",   "Jl. Akses Kereta Cepat, Makasar", HubType.HighSpeedRail, -6.2458, 106.8856),
            P("CGK",     "Bandara Soekarno-Hatta (CGK)",              "Tangerang",       "Pajang, Benda, Tangerang",        HubType.Airport,       -6.1256, 106.6559),

            // Bandung Raya, Jatinangor & West Java
            P("SHT_JTN", "Pool Shuttle Jatinangor (Depan Jatos)",     "Jatinangor",      "Jl. Raya Jatinangor No. 150",     HubType.ShuttlePool,   -6.9334, 107.7722),
            P("TRM_CLY", "Pool Bus / Gerbang Tol Cileunyi",           "Cileunyi",        "Jl. Raya Cileunyi, Kab. Bandung", HubType.BusTerminal,   -6.9397, 107.7525),
            P("KRL_RCK", "Stasiun Rancaekek (Commuter Line)",         "Rancaekek",       "Jl. Stasiun Rancaekek, Kab. Bandung", HubType.KrlStation, -6.9598, 107.7568),
            P("KRL_CBR", "Stasiun Cimekar (Commuter Line)",           "Bandung Timur",   "Cinunuk, Cileunyi, Kab. Bandung", HubType.KrlStation,    -6.9422, 107.7176),
            P("WHO_TGL", "Stasiun Whoosh Tegalluar Summarecon",       "Bandung Timur",   "Cibiru Hilir, Cileunyi",          HubType.HighSpeedRail, -6.9648, 107.7169),
            P("KAI_KAC", "Stasiun Kiaracondong (KAI Ekonomi)",        "Bandung",         "Jl. Stasiun Kiaracondong, Bandung", HubType.TrainStation,-6.9250, 107.6468),
            P("TRM_CCH", "Terminal Bus Cicaheum",                     "Bandung",         "Jl. A.H. Nasution, Kiaracondong", HubType.BusTerminal,   -6.9016, 107.6563),
            P("TRM_LWP", "Terminal Bus Leuwipanjang",                 "Bandung",         "Jl. Soekarno-Hatta, Bojongloa",   HubType.BusTerminal,   -6.9467, 107.5944),
            P("SHT_PST", "Pool Shuttle Pasteur (Cititrans / DayTrans)","Bandung",        "Jl. Dr. Djunjunan (Pasteur)",     HubType.ShuttlePool,   -6.8937, 107.5865),
            P("SHT_DU",  "Pool Shuttle Dipatiukur (Cititrans / Jackal)","Bandung",       "Jl. Dipati Ukur, Coblong",        HubType.ShuttlePool,   -6.8906, 107.6152),
            P("BDG",     "Stasiun Bandung (Hall)",                    "Bandung",         "Jl. Stasiun Barat, Kebon Jeruk",  HubType.TrainStation,  -6.9126, 107.6024),
            P("KJT",     "Bandara Internasional Kertajati (KJT)",     "Majalengka",      "Kertajati, Majalengka, Jawa Barat", HubType.Airport,     -6.6524, 108.1656),
            P("CRB",     "Stasiun Cirebon",                           "Cirebon",         "Jl. Siliwangi, Kejaksan, Cirebon",HubType.TrainStation,  -6.7056, 108.5554),

            // Central Java & DIY
            P("SMG",     "Stasiun Semarang Tawang",                   "Semarang",        "Jl. Taman Tawang No. 1",          HubType.TrainStation,  -6.9643, 110.4278),
            P("YOG",     "Stasiun Yogyakarta (Tugu)",                 "Yogyakarta",      "Jl. Margo Utomo, Gedong Tengen",  HubType.TrainStation,  -7.7892, 110.3635),
            P("KAI_LPN", "Stasiun Lempuyangan (KAI Ekonomi)",         "Yogyakarta",      "Jl. Lempuyangan, Danurejan",      HubType.TrainStation,  -7.7904, 110.3755),
            P("TRM_GIW", "Terminal Bus Giwangan",                     "Yogyakarta",      "Jl. Imogiri Timur, Umbulharjo",   HubType.BusTerminal,   -7.8342, 110.3924),
            P("YIA",     "Bandara Internasional Yogyakarta (YIA)",    "Kulon Progo",     "Temon, Kulon Progo, DIY",         HubType.Airport,       -7.9056, 110.0581),
            P("SLO",     "Stasiun Solo Balapan",                      "Surakarta",       "Jl. Wolter Monginsidi, Banjarsari", HubType.TrainStation,-7.5572, 110.8214),

            // East Java, Bali, Karimunjawa, Nusa Penida, Lombok & Sunda Strait
            P("PRT_JPR", "Pelabuhan Kartini Jepara",                  "Jepara",          "Bulu, Jepara, Jawa Tengah",       HubType.FerryPort,     -6.5892, 110.6542),
            P("PRT_KMJ", "Pelabuhan Karimunjawa",                     "Karimunjawa",     "Karimunjawa, Jepara, Jawa Tengah",HubType.FerryPort,     -5.8819, 110.4357),
            P("PRT_MRK", "Pelabuhan Merak (ASDP)",                    "Cilegon",         "Tamansari, Pulomerak, Banten",    HubType.FerryPort,     -5.9306, 105.9936),
            P("PRT_BKH", "Pelabuhan Bakauheni (ASDP)",                "Lampung Selatan", "Bakauheni, Lampung Selatan",      HubType.FerryPort,     -5.8691, 105.7524),
            P("BDL",     "Terminal Rajabasa / Bandar Lampung",        "Bandar Lampung",  "Jl. Z.A. Pagar Alam, Rajabasa",   HubType.BusTerminal,   -5.3752, 105.2392),
            P("SBY",     "Stasiun Surabaya Gubeng",                   "Surabaya",        "Jl. Gubeng Masjid, Tambaksari",   HubType.TrainStation,  -7.2654, 112.7520),
            P("TRM_BGS", "Terminal Bus Purabaya (Bungurasih)",        "Surabaya",        "Jl. Letjen Sutoyo, Waru",         HubType.BusTerminal,   -7.3511, 112.7250),
            P("SUB",     "Bandara Internasional Juanda (SUB)",        "Surabaya",        "Jl. Ir. H. Juanda, Sedati",       HubType.Airport,       -7.3798, 112.7868),
            P("MLG",     "Stasiun Malang Kota Baru",                  "Malang",          "Jl. Trunojoyo No. 10, Klojen",    HubType.TrainStation,  -7.9774, 112.6370),
            P("BWI",     "Stasiun & Pelabuhan Ketapang",              "Banyuwangi",      "Jl. Gatot Subroto, Kalipuro",     HubType.FerryPort,     -8.1436, 114.3925),
            P("GLM",     "Pelabuhan & Terminal Gilimanuk",            "Jembrana",        "Gilimanuk, Melaya, Jembrana",     HubType.FerryPort,     -8.1620, 114.4360),
            P("DPS",     "Terminal Bus Mengwi (Denpasar)",            "Denpasar",        "Jl. Raya Mengwi, Badung",         HubType.BusTerminal,   -8.5453, 115.1778),
            P("NGU",     "Bandara I Gusti Ngurah Rai (DPS)",          "Badung",          "Jl. Raya Gusti Ngurah Rai, Tuban",HubType.Airport,       -8.7482, 115.1672),
            P("PRT_SNR", "Pelabuhan Sanur (Fast Boat)",               "Denpasar",        "Jl. Matahari Terbit, Sanur",      HubType.FerryPort,     -8.6745, 115.2633),
            P("PRT_NPD", "Pelabuhan Banjar Nyuh (Nusa Penida)",       "Nusa Penida",     "Toyapakeh, Nusa Penida, Klungkung",HubType.FerryPort,    -8.6806, 115.4906),
            P("PRT_PDB", "Pelabuhan Padangbai (Bali)",                "Karangasem",      "Padangbai, Manggis, Karangasem",  HubType.FerryPort,     -8.5327, 115.5091),
            P("PRT_LMB", "Pelabuhan Lembar (Lombok)",                 "Lombok Barat",    "Lembar, Lombok Barat, NTB",       HubType.FerryPort,     -8.7327, 116.0748),
            P("LOP",     "Bandara Internasional Lombok (LOP)",        "Lombok Tengah",   "Pujut, Lombok Tengah, NTB",       HubType.Airport,       -8.7573, 116.2767),
        };
        db.Places.AddRange(places);

        var connections = new List<ConnectionEntity>();
        void Bi(string a, string b, TransportMode m, decimal fare, int mins, DataQuality dq, string note, string? sys = null, decimal? cont = null)
        {
            connections.Add(new ConnectionEntity { FromPlaceId = a, ToPlaceId = b, Mode = m, FareRupiah = fare, DurationMinutes = mins, FareQuality = dq, Note = note, FareSystem = sys, ContinuationFareRupiah = cont });
            connections.Add(new ConnectionEntity { FromPlaceId = b, ToPlaceId = a, Mode = m, FareRupiah = fare, DurationMinutes = mins, FareQuality = dq, Note = note, FareSystem = sys, ContinuationFareRupiah = cont });
        }

        // TransJakarta (Integrated Rp 3.500 flat)
        Bi("TJ_SLP", "TJ_SMG",  TransportMode.TransJakarta, 3_500m, 18, DataQuality.Verified, "Koridor 9 (Pluit–Pinang Ranti)", "TJ", 0m);
        Bi("TJ_SMG", "TJ_CWG",  TransportMode.TransJakarta, 3_500m, 24, DataQuality.Verified, "Koridor 9 via Gatot Subroto", "TJ", 0m);
        Bi("TJ_CWG", "TRM_KPR", TransportMode.TransJakarta, 3_500m, 22, DataQuality.Verified, "Koridor 7 (Kampung Rambutan)", "TJ", 0m);
        Bi("TJ_CWG", "WHO_HLM", TransportMode.TransJakarta, 3_500m, 14, DataQuality.Verified, "Koridor 7W (Cawang–Halim)", "TJ", 0m);
        Bi("TJ_SLP", "JKT",     TransportMode.TransJakarta, 3_500m, 30, DataQuality.Verified, "Koridor 9 → 1A/2 via Harmoni", "TJ", 0m);
        Bi("TJ_SLP", "KAI_PSE", TransportMode.TransJakarta, 3_500m, 36, DataQuality.Verified, "Koridor 9 → 2 via Senen", "TJ", 0m);

        // Interchanges
        Bi("TJ_SMG",  "SHT_SMG", TransportMode.Walk, 0m,  4, DataQuality.Verified, "Jalan kaki 250m ke Plaza Semanggi");
        Bi("KRL_SUD", "MRT_DKA", TransportMode.Walk, 0m,  4, DataQuality.Verified, "Terowongan Kendal Dukuh Atas (250m)");
        Bi("MRT_DKA", "LRT_DKA", TransportMode.Walk, 0m,  7, DataQuality.Verified, "JPO Integrasi Dukuh Atas (500m)");
        Bi("KRL_SUD", "LRT_DKA", TransportMode.Walk, 0m,  7, DataQuality.Verified, "JPO Integrasi Dukuh Atas (500m)");
        Bi("KAI_LPN", "YOG",     TransportMode.Walk, 0m, 18, DataQuality.Verified, "Jalan kaki 1,4 km (Lempuyangan–Tugu)");

        // MRT Jakarta (Integrated single-line)
        Bi("MRT_LBB", "MRT_BLM", TransportMode.MRT, 7_000m, 13, DataQuality.Verified, "MRT Lin Utara–Selatan", "MRT", 4_000m);
        Bi("MRT_BLM", "MRT_SNY", TransportMode.MRT, 5_000m,  6, DataQuality.Verified, "MRT Lin Utara–Selatan", "MRT", 2_000m);
        Bi("MRT_SNY", "MRT_DKA", TransportMode.MRT, 5_000m,  8, DataQuality.Verified, "MRT Lin Utara–Selatan", "MRT", 2_000m);

        // Jakarta KRL + KA Bandara + LRT
        Bi("KRL_PLM", "KRL_SUD", TransportMode.KRL,   3_000m, 18, DataQuality.Verified, "KRL Rangkasbitung → Tanah Abang → Sudirman", "KRL", 0m);
        Bi("KRL_UI",  "KRL_SUD", TransportMode.KRL,   4_000m, 34, DataQuality.Verified, "KRL Lin Bogor (UI → Manggarai → Sudirman)", "KRL", 1_000m);
        Bi("KRL_SUD", "KAI_PSE", TransportMode.KRL,   3_000m, 24, DataQuality.Verified, "KRL Lin Lingkar (Sudirman–Pasar Senen)", "KRL", 0m);
        Bi("KRL_SUD", "CGK",     TransportMode.Train, 70_000m, 48, DataQuality.Verified, "KA Bandara Soekarno-Hatta (BNI City–CGK)");
        Bi("LRT_DKA", "WHO_HLM", TransportMode.LRT,   12_000m, 22, DataQuality.Verified, "LRT Jabodebek Lin Bekasi (Dukuh Atas–Halim)");

        // Bandung Raya Urban Transit (Commuter Line Bandung Raya flat Rp 5.000 + local feeders)
        Bi("KRL_RCK", "KRL_CBR", TransportMode.KRL,     5_000m,  8, DataQuality.Verified,  "Commuter Line Bandung Raya (Rancaekek–Cimekar)", "CL_BDG", 0m);
        Bi("KRL_CBR", "KAI_KAC", TransportMode.KRL,     5_000m, 14, DataQuality.Verified,  "Commuter Line Bandung Raya (Cimekar–Kiaracondong)", "CL_BDG", 0m);
        Bi("KAI_KAC", "BDG",     TransportMode.KRL,     5_000m, 12, DataQuality.Verified,  "Commuter Line Bandung Raya (Kiaracondong–Bandung)", "CL_BDG", 0m);
        Bi("KRL_CBR", "WHO_TGL", TransportMode.Shuttle, 15_000m, 12, DataQuality.Estimated, "Feeder DAMRI Cimekar–Whoosh Tegalluar");
        Bi("TRM_CLY", "SHT_JTN", TransportMode.Bus,     5_000m, 15, DataQuality.Estimated, "Angkot Cileunyi–Jatinangor");
        Bi("TRM_CLY", "TRM_CCH", TransportMode.Bus,     5_000m, 32, DataQuality.Verified,  "Trans Metro Pasundan / DAMRI Cileunyi–Cicaheum");
        Bi("TRM_CLY", "KAI_KAC", TransportMode.Bus,    10_000m, 30, DataQuality.Estimated, "Angkot / DAMRI Cileunyi–Kiaracondong");
        Bi("SHT_PST", "BDG",     TransportMode.Ojek,   18_000m, 18, DataQuality.Estimated, "Est. GoRide / GrabBike · 4,2 km");
        Bi("SHT_DU",  "BDG",     TransportMode.Ojek,   17_000m, 16, DataQuality.Estimated, "Est. GoRide / GrabBike · 3,8 km");
        Bi("SHT_JTN", "KJT",     TransportMode.Shuttle, 80_000m, 65, DataQuality.Estimated, "DAMRI / Cititrans Tol Cisumdawu (Jatinangor–Kertajati)");
        Bi("SHT_PST", "KJT",     TransportMode.Shuttle, 90_000m, 85, DataQuality.Estimated, "DAMRI / Cititrans Tol Cisumdawu (Bandung–Kertajati)");

        // Jakarta & Bodetabek <-> Jatinangor / Bandung
        Bi("SHT_SLP", "SHT_JTN", TransportMode.Shuttle, 115_000m, 195, DataQuality.Estimated, "DayTrans / Cititrans Slipi–Jatinangor");
        Bi("SHT_SMG", "SHT_JTN", TransportMode.Shuttle, 120_000m, 190, DataQuality.Estimated, "Cititrans / Bhinneka Semanggi–Jatinangor");
        Bi("SHT_FTW", "SHT_JTN", TransportMode.Shuttle, 125_000m, 185, DataQuality.Estimated, "Cititrans Fatmawati–Jatinangor");
        Bi("SHT_DPK", "SHT_JTN", TransportMode.Shuttle, 110_000m, 185, DataQuality.Estimated, "Arnes / Baraya Margonda–Jatinangor");
        Bi("SHT_SLP", "SHT_PST", TransportMode.Shuttle, 110_000m, 165, DataQuality.Estimated, "DayTrans / Pasteur Trans Slipi–Pasteur");
        Bi("SHT_SLP", "SHT_DU",  TransportMode.Shuttle, 120_000m, 175, DataQuality.Estimated, "Cititrans / Jackal Slipi–Dipatiukur");
        Bi("SHT_SMG", "SHT_PST", TransportMode.Shuttle, 115_000m, 160, DataQuality.Estimated, "Cititrans Semanggi–Pasteur");
        Bi("SHT_SMG", "SHT_DU",  TransportMode.Shuttle, 125_000m, 170, DataQuality.Estimated, "Cititrans Semanggi–Dipatiukur");
        Bi("SHT_DPK", "SHT_PST", TransportMode.Shuttle, 105_000m, 170, DataQuality.Estimated, "Arnes / Baraya Margonda–Pasteur");
        Bi("TRM_KPR", "TRM_CLY", TransportMode.Bus,      60_000m, 195, DataQuality.Verified,  "Bus Primajasa AC (Kp. Rambutan–Cileunyi)");
        Bi("TRM_KLD", "TRM_CLY", TransportMode.Bus,      65_000m, 220, DataQuality.Estimated, "Bus Primajasa / MGI (Kalideres–Cileunyi)");
        Bi("TRM_KPR", "TRM_LWP", TransportMode.Bus,      65_000m, 185, DataQuality.Verified,  "Bus Primajasa AC (Kp. Rambutan–Leuwipanjang)");
        Bi("WHO_HLM", "WHO_TGL", TransportMode.Whoosh,  200_000m,  46, DataQuality.Verified,  "KCIC Whoosh Premium Economy (Halim–Tegalluar)");
        Bi("JKT",     "BDG",     TransportMode.Train,   150_000m, 175, DataQuality.Verified,  "KA Parahyangan (Gambir–Bandung)");

        // Bandung / Cileunyi <-> Central & East Java + Bali (Direct Eastbound Corridors!)
        Bi("KAI_KAC", "KAI_LPN", TransportMode.Train,   84_000m, 435, DataQuality.Verified,  "KA Kahuripan / Pasundan PSO (Kiaracondong–Lempuyangan)");
        Bi("KAI_KAC", "SLO",     TransportMode.Train,   84_000m, 485, DataQuality.Verified,  "KA Kahuripan / Pasundan (Kiaracondong–Solo)");
        Bi("KAI_KAC", "SBY",     TransportMode.Train,   94_000m, 690, DataQuality.Verified,  "KA Pasundan PSO (Kiaracondong–Surabaya Gubeng)");
        Bi("KAI_KAC", "MLG",     TransportMode.Train,  240_000m, 745, DataQuality.Verified,  "KA Malabar Ekonomi (Kiaracondong–Malang)");
        Bi("BDG",     "YOG",     TransportMode.Train,  220_000m, 390, DataQuality.Verified,  "KA Lodaya / Argo Wilis (Bandung–Yogyakarta Tugu)");
        Bi("BDG",     "SLO",     TransportMode.Train,  240_000m, 440, DataQuality.Verified,  "KA Lodaya / Argo Wilis (Bandung–Solo Balapan)");
        Bi("BDG",     "SMG",     TransportMode.Train,  185_000m, 410, DataQuality.Verified,  "KA Harina / Ciremai (Bandung–Semarang Tawang)");
        Bi("BDG",     "SBY",     TransportMode.Train,  390_000m, 615, DataQuality.Verified,  "KA Argo Wilis / Turangga (Bandung–Surabaya)");
        Bi("BDG",     "CRB",     TransportMode.Train,  115_000m, 225, DataQuality.Verified,  "KA Ciremai / Harina (Bandung–Cirebon)");
        Bi("TRM_CLY", "TRM_GIW", TransportMode.Bus,    145_000m, 510, DataQuality.Estimated, "Bus AKAP Budiman / Sugeng Rahayu (Cileunyi–Giwangan)");
        Bi("TRM_CLY", "TRM_BGS", TransportMode.Bus,    250_000m, 750, DataQuality.Estimated, "Bus AKAP Sugeng Rahayu / Eka (Cileunyi–Purabaya)");
        Bi("TRM_CCH", "TRM_GIW", TransportMode.Bus,    150_000m, 540, DataQuality.Estimated, "Bus AKAP Budiman / Pahala Kencana (Cicaheum–Giwangan)");
        Bi("TRM_CCH", "DPS",     TransportMode.Bus,    460_000m,1320, DataQuality.Estimated, "Bus AKAP Gunung Harta / Pahala Kencana (Bandung–Bali)");

        // Yogyakarta / Solo Urban & Airport Rail
        Bi("KAI_LPN", "YOG",     TransportMode.KRL,      8_000m,   5, DataQuality.Verified,  "KRL Jogja–Solo (Lempuyangan–Tugu)", "KRL_YOG", 0m);
        Bi("KAI_LPN", "SLO",     TransportMode.KRL,      8_000m,  62, DataQuality.Verified,  "KRL Jogja–Solo (Lempuyangan–Solo Balapan)", "KRL_YOG", 0m);
        Bi("YOG",     "YIA",     TransportMode.Train,   20_000m,  39, DataQuality.Verified,  "KA Bandara YIA Reguler (Tugu–YIA)");

        // Jakarta / Cirebon / Central & East Java <-> Bali
        Bi("KAI_PSE", "CRB",     TransportMode.Train,   85_000m, 175, DataQuality.Verified,  "KA Tegal Bahari / Airlangga (Pasar Senen–Cirebon)");
        Bi("JKT",     "CRB",     TransportMode.Train,  185_000m, 160, DataQuality.Verified,  "KA Argo Cheribon (Gambir–Cirebon)");
        Bi("CRB",     "SMG",     TransportMode.Train,   95_000m, 190, DataQuality.Verified,  "KA Kaligung / Ciremai (Cirebon–Semarang)");
        Bi("KAI_PSE", "SBY",     TransportMode.Train,  150_000m, 660, DataQuality.Verified,  "KA Jayakarta / Airlangga (Pasar Senen–Surabaya)");
        Bi("KAI_PSE", "KAI_LPN", TransportMode.Train,   74_000m, 465, DataQuality.Verified,  "KA Bengawan PSO (Pasar Senen–Lempuyangan)");
        Bi("KAI_PSE", "YOG",     TransportMode.Train,  135_000m, 450, DataQuality.Verified,  "KA Progo / Bogowonto (Pasar Senen–Yogyakarta)");
        Bi("KAI_PSE", "SMG",     TransportMode.Train,  115_000m, 345, DataQuality.Verified,  "KA Airlangga / Tawang Jaya");
        Bi("JKT",     "YOG",     TransportMode.Train,  390_000m, 390, DataQuality.Verified,  "KA Taksaka Eksekutif");
        Bi("JKT",     "SBY",     TransportMode.Train,  540_000m, 495, DataQuality.Verified,  "KA Argo Bromo Anggrek / Bima");
        Bi("SMG",     "SBY",     TransportMode.Train,  105_000m, 245, DataQuality.Verified,  "KA Ambarawa / Dharmawangsa");
        Bi("SMG",     "SLO",     TransportMode.Train,   75_000m, 135, DataQuality.Verified,  "KA Joglosemarkerto (Semarang–Solo)");
        Bi("KAI_LPN", "SBY",     TransportMode.Train,   88_000m, 285, DataQuality.Verified,  "KA Sri Tanjung / Logawa (Lempuyangan–Surabaya)");
        Bi("KAI_LPN", "BWI",     TransportMode.Train,   88_000m, 750, DataQuality.Verified,  "KA Sri Tanjung PSO (Lempuyangan–Ketapang)");
        Bi("YOG",     "SBY",     TransportMode.Train,  195_000m, 240, DataQuality.Verified,  "KA Sancaka (Yogyakarta–Surabaya Gubeng)");
        Bi("SLO",     "SBY",     TransportMode.Train,   88_000m, 205, DataQuality.Verified,  "KA Sri Tanjung / Sancaka (Solo–Surabaya)");
        Bi("SBY",     "BWI",     TransportMode.Train,   88_000m, 360, DataQuality.Verified,  "KA Sri Tanjung / Probowangi");
        Bi("SBY",     "MLG",     TransportMode.Train,   35_000m, 120, DataQuality.Verified,  "Commuter Line Penataran");
        Bi("MLG",     "BWI",     TransportMode.Train,   62_000m, 410, DataQuality.Verified,  "KA Tawang Alun");
        Bi("BWI",     "GLM",     TransportMode.Ferry,   10_600m,  45, DataQuality.Verified,  "ASDP Ferizy Ketapang–Gilimanuk");
        Bi("GLM",     "DPS",     TransportMode.Bus,     60_000m, 225, DataQuality.Estimated, "Bus AKDP Gilimanuk–Terminal Mengwi");
        Bi("TRM_PGB", "DPS",     TransportMode.Bus,    540_000m,1440, DataQuality.Estimated, "Bus AKAP Gunung Harta / Pahala Kencana");
        Bi("TRM_KPR", "TRM_GIW", TransportMode.Bus,    210_000m, 540, DataQuality.Estimated, "Bus AKAP Eksekutif (Kp. Rambutan–Giwangan)");
        Bi("TRM_BGS", "DPS",     TransportMode.Bus,    215_000m, 660, DataQuality.Estimated, "Bus Malam Purabaya–Terminal Mengwi");
        Bi("SBY",     "TRM_BGS", TransportMode.Ojek,    26_000m,  28, DataQuality.Estimated, "Est. GoRide / GrabBike · 10,5 km");
        Bi("SBY",     "SUB",     TransportMode.Ojek,    42_000m,  38, DataQuality.Estimated, "Est. GoRide / GrabBike · 17 km");
        Bi("TRM_GIW", "YOG",     TransportMode.Ojek,    24_000m,  20, DataQuality.Estimated, "Est. GoRide / GrabBike · 6,5 km");
        Bi("TRM_GIW", "KAI_LPN", TransportMode.Ojek,    22_000m,  18, DataQuality.Estimated, "Est. GoRide / GrabBike · 5,8 km");

        // Domestic Flights & Inter-Island Ferries
        Bi("SMG",     "PRT_JPR", TransportMode.Shuttle,  55_000m, 125, DataQuality.Estimated, "Travel / Bus Semarang–Pelabuhan Kartini Jepara");
        Bi("PRT_JPR", "PRT_KMJ", TransportMode.Ferry,   105_000m, 270, DataQuality.Verified,  "KMP Siginjai ASDP (Jepara–Karimunjawa)");
        Bi("PRT_JPR", "PRT_KMJ", TransportMode.Ferry,   200_000m, 120, DataQuality.Verified,  "Kapal Cepat Express Bahari (Jepara–Karimunjawa)");
        Bi("TRM_KLD", "PRT_MRK", TransportMode.Bus,      40_000m, 120, DataQuality.Estimated, "Bus AKAP Kalideres–Pelabuhan Merak");
        Bi("PRT_MRK", "PRT_BKH", TransportMode.Ferry,    22_700m, 135, DataQuality.Verified,  "ASDP Ferizy Reguler (Merak–Bakauheni)");
        Bi("PRT_BKH", "BDL",     TransportMode.Bus,      45_000m, 105, DataQuality.Estimated, "Bus Trans Sumatra / DAMRI (Bakauheni–Bandar Lampung)");
        Bi("DPS",     "PRT_SNR", TransportMode.Ojek,     38_000m,  40, DataQuality.Estimated, "Est. GoRide / GrabBike · 18 km Mengwi–Sanur");
        Bi("NGU",     "PRT_SNR", TransportMode.Ojek,     36_000m,  35, DataQuality.Estimated, "Est. GoRide / GrabBike · 16 km Bandara–Sanur");
        Bi("PRT_SNR", "PRT_NPD", TransportMode.Ferry,   125_000m,  45, DataQuality.Estimated, "Fast Boat Sanur–Banjar Nyuh Nusa Penida");
        Bi("PRT_SNR", "PRT_PDB", TransportMode.Shuttle,  85_000m,  75, DataQuality.Estimated, "Shuttle / Travel Sanur–Pelabuhan Padangbai");
        Bi("PRT_PDB", "PRT_LMB", TransportMode.Ferry,    65_000m, 270, DataQuality.Verified,  "ASDP Ferizy Padangbai–Lembar Lombok");
        Bi("PRT_LMB", "LOP",     TransportMode.Shuttle,  75_000m,  55, DataQuality.Estimated, "DAMRI / Travel Lembar–Bandara Lombok");
        Bi("CGK",     "YIA",     TransportMode.Flight,  820_000m,  75, DataQuality.Estimated, "Penerbangan langsung CGK–YIA");
        Bi("CGK",     "SUB",     TransportMode.Flight,  880_000m,  90, DataQuality.Estimated, "Penerbangan langsung CGK–SUB");
        Bi("CGK",     "NGU",     TransportMode.Flight,1_180_000m, 115, DataQuality.Estimated, "Penerbangan langsung CGK–DPS");
        Bi("CGK",     "LOP",     TransportMode.Flight,1_250_000m, 120, DataQuality.Estimated, "Penerbangan langsung CGK–LOP (Lombok)");
        Bi("KJT",     "SUB",     TransportMode.Flight,  890_000m,  85, DataQuality.Estimated, "Penerbangan langsung KJT–SUB");
        Bi("KJT",     "NGU",     TransportMode.Flight,  980_000m,  95, DataQuality.Estimated, "Penerbangan langsung KJT–DPS");
        Bi("YIA",     "NGU",     TransportMode.Flight,  850_000m,  80, DataQuality.Estimated, "Penerbangan langsung YIA–DPS");
        Bi("SUB",     "NGU",     TransportMode.Flight,  620_000m,  60, DataQuality.Estimated, "Penerbangan langsung SUB–DPS");
        Bi("SUB",     "LOP",     TransportMode.Flight,  720_000m,  65, DataQuality.Estimated, "Penerbangan langsung SUB–LOP");
        Bi("NGU",     "LOP",     TransportMode.Flight,  480_000m,  35, DataQuality.Estimated, "Penerbangan langsung DPS–LOP");
        Bi("NGU",     "DPS",     TransportMode.Bus,      20_000m,  70, DataQuality.Verified,  "Trans Metro Dewata (Bandara–Mengwi)");

        db.Connections.AddRange(connections);
        await db.SaveChangesAsync(ct);
    }

    private static PlaceEntity P(string id, string name, string city, string addr, HubType type, double lat, double lon) =>
        new() { Id = id, Name = name, City = city, Address = addr, HubType = type, Latitude = lat, Longitude = lon };
}
