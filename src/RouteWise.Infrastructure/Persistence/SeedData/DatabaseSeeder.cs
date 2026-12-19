using Microsoft.EntityFrameworkCore;
using RouteWise.Core.Domain;
using RouteWise.Infrastructure.Persistence.Entities;

namespace RouteWise.Infrastructure.Persistence.SeedData;

/// <summary>
/// Seeds the Indonesian typed multimodal hub network (urban MRT/KRL/LRT/TransJakarta,
/// intercity Shuttle pools, Bus terminals, Whoosh HSR, KAI stations, Ferry ports, Airports).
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

            // Bandung & Jatinangor
            P("SHT_JTN", "Pool Shuttle Jatinangor (Depan Jatos)",     "Jatinangor",      "Jl. Raya Jatinangor No. 150",     HubType.ShuttlePool,   -6.9334, 107.7722),
            P("TRM_CLY", "Pool Bus / Gerbang Tol Cileunyi",           "Cileunyi",        "Jl. Raya Cileunyi, Kab. Bandung", HubType.BusTerminal,   -6.9397, 107.7525),
            P("SHT_PST", "Pool Shuttle Pasteur (Cititrans / DayTrans)","Bandung",        "Jl. Dr. Djunjunan (Pasteur)",     HubType.ShuttlePool,   -6.8937, 107.5865),
            P("SHT_DU",  "Pool Shuttle Dipatiukur (Cititrans / Jackal)","Bandung",       "Jl. Dipati Ukur, Coblong",        HubType.ShuttlePool,   -6.8906, 107.6152),
            P("WHO_TGL", "Stasiun Whoosh Tegalluar Summarecon",       "Bandung Timur",   "Cibiru Hilir, Cileunyi",          HubType.HighSpeedRail, -6.9648, 107.7169),
            P("BDG",     "Stasiun Bandung (Hall)",                    "Bandung",         "Jl. Stasiun Barat, Kebon Jeruk",  HubType.TrainStation,  -6.9126, 107.6024),

            // Central & East Java + Bali
            P("SMG",     "Stasiun Semarang Tawang",                   "Semarang",        "Jl. Taman Tawang No. 1",          HubType.TrainStation,  -6.9643, 110.4278),
            P("YOG",     "Stasiun Yogyakarta (Tugu)",                 "Yogyakarta",      "Jl. Margo Utomo, Gedong Tengen",  HubType.TrainStation,  -7.7892, 110.3635),
            P("TRM_GIW", "Terminal Bus Giwangan",                     "Yogyakarta",      "Jl. Imogiri Timur, Umbulharjo",   HubType.BusTerminal,   -7.8342, 110.3924),
            P("SBY",     "Stasiun Surabaya Gubeng",                   "Surabaya",        "Jl. Gubeng Masjid, Tambaksari",   HubType.TrainStation,  -7.2654, 112.7520),
            P("TRM_BGS", "Terminal Bus Purabaya (Bungurasih)",        "Surabaya",        "Jl. Letjen Sutoyo, Waru",         HubType.BusTerminal,   -7.3511, 112.7250),
            P("SUB",     "Bandara Internasional Juanda (SUB)",        "Surabaya",        "Jl. Ir. H. Juanda, Sedati",       HubType.Airport,       -7.3798, 112.7868),
            P("MLG",     "Stasiun Malang Kota Baru",                  "Malang",          "Jl. Trunojoyo No. 10, Klojen",    HubType.TrainStation,  -7.9774, 112.6370),
            P("BWI",     "Stasiun & Pelabuhan Ketapang",              "Banyuwangi",      "Jl. Gatot Subroto, Kalipuro",     HubType.FerryPort,     -8.1436, 114.3925),
            P("GLM",     "Pelabuhan & Terminal Gilimanuk",            "Jembrana",        "Gilimanuk, Melaya, Jembrana",     HubType.FerryPort,     -8.1620, 114.4360),
            P("DPS",     "Terminal Bus Mengwi (Denpasar)",            "Denpasar",        "Jl. Raya Mengwi, Badung",         HubType.BusTerminal,   -8.5453, 115.1778),
            P("NGU",     "Bandara I Gusti Ngurah Rai (DPS)",          "Badung",          "Jl. Raya Gusti Ngurah Rai, Tuban",HubType.Airport,       -8.7482, 115.1672),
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
        Bi("TJ_SMG",  "SHT_SMG", TransportMode.Walk, 0m, 4, DataQuality.Verified, "Jalan kaki 250m ke Plaza Semanggi");
        Bi("KRL_SUD", "MRT_DKA", TransportMode.Walk, 0m, 4, DataQuality.Verified, "Terowongan Kendal Dukuh Atas (250m)");
        Bi("MRT_DKA", "LRT_DKA", TransportMode.Walk, 0m, 7, DataQuality.Verified, "JPO Integrasi Dukuh Atas (500m)");
        Bi("KRL_SUD", "LRT_DKA", TransportMode.Walk, 0m, 7, DataQuality.Verified, "JPO Integrasi Dukuh Atas (500m)");

        // MRT Jakarta (Integrated single-line)
        Bi("MRT_LBB", "MRT_BLM", TransportMode.MRT, 7_000m, 13, DataQuality.Verified, "MRT Lin Utara–Selatan", "MRT", 4_000m);
        Bi("MRT_BLM", "MRT_SNY", TransportMode.MRT, 5_000m,  6, DataQuality.Verified, "MRT Lin Utara–Selatan", "MRT", 2_000m);
        Bi("MRT_SNY", "MRT_DKA", TransportMode.MRT, 5_000m,  8, DataQuality.Verified, "MRT Lin Utara–Selatan", "MRT", 2_000m);

        // KRL + KA Bandara + LRT
        Bi("KRL_PLM", "KRL_SUD", TransportMode.KRL,   3_000m, 18, DataQuality.Verified, "KRL Rangkasbitung → Tanah Abang → Sudirman", "KRL", 0m);
        Bi("KRL_UI",  "KRL_SUD", TransportMode.KRL,   4_000m, 34, DataQuality.Verified, "KRL Lin Bogor (UI → Manggarai → Sudirman)", "KRL", 1_000m);
        Bi("KRL_SUD", "KAI_PSE", TransportMode.KRL,   3_000m, 24, DataQuality.Verified, "KRL Lin Lingkar (Sudirman–Pasar Senen)", "KRL", 0m);
        Bi("KRL_SUD", "CGK",     TransportMode.Train, 70_000m, 48, DataQuality.Verified, "KA Bandara Soekarno-Hatta (BNI City–CGK)");
        Bi("LRT_DKA", "WHO_HLM", TransportMode.LRT,   12_000m, 22, DataQuality.Verified, "LRT Jabodebek Lin Bekasi (Dukuh Atas–Halim)");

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
        Bi("TRM_CLY", "SHT_JTN", TransportMode.Bus,       5_000m,  15, DataQuality.Estimated, "Angkot Cileunyi–Jatinangor");
        Bi("WHO_HLM", "WHO_TGL", TransportMode.Whoosh,  200_000m,  46, DataQuality.Verified,  "KCIC Whoosh Premium Economy (Halim–Tegalluar)");
        Bi("JKT",     "BDG",     TransportMode.Train,   150_000m, 175, DataQuality.Verified,  "KA Parahyangan (Gambir–Bandung)");
        Bi("SHT_PST", "BDG",     TransportMode.Ojek,     18_000m,  18, DataQuality.Estimated, "Est. GoRide / GrabBike · 4,2 km");
        Bi("SHT_DU",  "BDG",     TransportMode.Ojek,     17_000m,  16, DataQuality.Estimated, "Est. GoRide / GrabBike · 3,8 km");

        // Java <-> Bali
        Bi("KAI_PSE", "SBY",     TransportMode.Train,  150_000m, 660, DataQuality.Verified,  "KA Jayakarta / Airlangga");
        Bi("KAI_PSE", "YOG",     TransportMode.Train,  135_000m, 465, DataQuality.Verified,  "KA Bengawan / Progo");
        Bi("KAI_PSE", "SMG",     TransportMode.Train,  115_000m, 345, DataQuality.Verified,  "KA Airlangga / Tawang Jaya");
        Bi("JKT",     "YOG",     TransportMode.Train,  390_000m, 390, DataQuality.Verified,  "KA Taksaka Eksekutif");
        Bi("JKT",     "SBY",     TransportMode.Train,  540_000m, 495, DataQuality.Verified,  "KA Argo Bromo Anggrek / Bima");
        Bi("BDG",     "YOG",     TransportMode.Train,  195_000m, 410, DataQuality.Verified,  "KA Lodaya / Malabar");
        Bi("SMG",     "SBY",     TransportMode.Train,  105_000m, 245, DataQuality.Verified,  "KA Ambarawa / Dharmawangsa");
        Bi("YOG",     "SBY",     TransportMode.Train,   95_000m, 255, DataQuality.Verified,  "KA Sri Tanjung / Sancaka");
        Bi("SBY",     "BWI",     TransportMode.Train,   88_000m, 360, DataQuality.Verified,  "KA Sri Tanjung / Probowangi");
        Bi("SBY",     "MLG",     TransportMode.Train,   35_000m, 120, DataQuality.Verified,  "Commuter Line Penataran");
        Bi("MLG",     "BWI",     TransportMode.Train,   62_000m, 410, DataQuality.Verified,  "KA Tawang Alun");
        Bi("BWI",     "GLM",     TransportMode.Ferry,   10_600m,  45, DataQuality.Verified,  "ASDP Ferizy Ketapang–Gilimanuk");
        Bi("GLM",     "DPS",     TransportMode.Bus,     60_000m, 225, DataQuality.Estimated, "Bus AKDP Gilimanuk–Terminal Mengwi");
        Bi("TRM_PGB", "DPS",     TransportMode.Bus,    540_000m,1440, DataQuality.Estimated, "Bus AKAP Gunung Harta / Pahala Kencana");
        Bi("TRM_KPR", "TRM_GIW", TransportMode.Bus,    210_000m, 540, DataQuality.Estimated, "Bus AKAP Eksekutif (Kp. Rambutan–Giwangan)");
        Bi("TRM_BGS", "DPS",     TransportMode.Bus,    215_000m, 660, DataQuality.Estimated, "Bus Malam Purabaya–Terminal Mengwi");
        Bi("SBY",     "TRM_BGS", TransportMode.Ojek,    26_000m,  28, DataQuality.Estimated, "Ojek 10,5 km Gubeng–Purabaya");
        Bi("SBY",     "SUB",     TransportMode.Ojek,    42_000m,  38, DataQuality.Estimated, "Ojek 17 km Gubeng–Juanda");
        Bi("TRM_GIW", "YOG",     TransportMode.Ojek,    18_000m,  20, DataQuality.Estimated, "Ojek 6,5 km Giwangan–St. Tugu");
        Bi("CGK",     "NGU",     TransportMode.Flight,1_180_000m,115, DataQuality.Estimated, "Penerbangan langsung CGK–DPS");
        Bi("CGK",     "SUB",     TransportMode.Flight,  880_000m, 90, DataQuality.Estimated, "Penerbangan langsung CGK–SUB");
        Bi("SUB",     "NGU",     TransportMode.Flight,  620_000m, 60, DataQuality.Estimated, "Penerbangan langsung SUB–DPS");
        Bi("NGU",     "DPS",     TransportMode.Bus,     20_000m,  70, DataQuality.Verified,  "Trans Metro Dewata (Bandara–Mengwi)");

        db.Connections.AddRange(connections);
        await db.SaveChangesAsync(ct);
    }

    private static PlaceEntity P(string id, string name, string city, string addr, HubType type, double lat, double lon) =>
        new() { Id = id, Name = name, City = city, Address = addr, HubType = type, Latitude = lat, Longitude = lon };
}
