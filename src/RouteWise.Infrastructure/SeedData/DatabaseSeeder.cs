using Microsoft.EntityFrameworkCore;
using RouteWise.Core.Domain;
using RouteWise.Infrastructure.Entities;
using RouteWise.Infrastructure.Persistence;

namespace RouteWise.Infrastructure.SeedData;

/// <summary>
/// Creates the database (if missing) and inserts the sample Jakarta -> Bali
/// network once, so the API has real rows to serve before real feeds arrive.
/// </summary>
public static class DatabaseSeeder
{
    public static async Task SeedAsync(RouteWiseDbContext db, CancellationToken ct = default)
    {
        await db.Database.EnsureCreatedAsync(ct);

        if (await db.Places.AnyAsync(ct))
            return; // Already seeded.

        var places = new[]
        {
            new PlaceEntity { Id = "JKT", Name = "Jakarta (Gambir)",      City = "Jakarta",    Latitude = -6.1766, Longitude = 106.8306 },
            new PlaceEntity { Id = "SBY", Name = "Surabaya (Gubeng)",     City = "Surabaya",   Latitude = -7.2654, Longitude = 112.7520 },
            new PlaceEntity { Id = "BWI", Name = "Banyuwangi (Ketapang)", City = "Banyuwangi", Latitude = -8.1436, Longitude = 114.3925 },
            new PlaceEntity { Id = "GLM", Name = "Gilimanuk Port",        City = "Jembrana",   Latitude = -8.1620, Longitude = 114.4360 },
            new PlaceEntity { Id = "DPS", Name = "Denpasar (Mengwi)",     City = "Denpasar",   Latitude = -8.6500, Longitude = 115.1670 },
        };
        db.Places.AddRange(places);

        var connections = new[]
        {
            new ConnectionEntity { FromPlaceId = "JKT", ToPlaceId = "SBY", Mode = TransportMode.Train,  FareRupiah = 150_000m, DurationMinutes = 660, FareQuality = DataQuality.Verified },
            new ConnectionEntity { FromPlaceId = "SBY", ToPlaceId = "BWI", Mode = TransportMode.Train,  FareRupiah = 88_000m,  DurationMinutes = 360, FareQuality = DataQuality.Verified },
            new ConnectionEntity { FromPlaceId = "BWI", ToPlaceId = "GLM", Mode = TransportMode.Ferry,  FareRupiah = 10_000m,  DurationMinutes = 45,  FareQuality = DataQuality.Estimated },
            new ConnectionEntity { FromPlaceId = "GLM", ToPlaceId = "DPS", Mode = TransportMode.Bus,    FareRupiah = 60_000m,  DurationMinutes = 240, FareQuality = DataQuality.Estimated },
            new ConnectionEntity { FromPlaceId = "JKT", ToPlaceId = "SBY", Mode = TransportMode.Flight, FareRupiah = 900_000m, DurationMinutes = 90,  FareQuality = DataQuality.Estimated },
        };
        db.Connections.AddRange(connections);

        await db.SaveChangesAsync(ct);
    }
}
