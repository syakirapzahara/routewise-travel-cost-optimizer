using Microsoft.EntityFrameworkCore;
using RouteWise.Infrastructure.Persistence.Entities;

namespace RouteWise.Infrastructure.Persistence;

/// <summary>
/// EF Core DbContext mapping Places and Connections to SQL Server
/// with referential integrity on both FromPlaceId and ToPlaceId.
/// </summary>
public class RouteWiseDbContext : DbContext
{
    public RouteWiseDbContext(DbContextOptions<RouteWiseDbContext> options)
        : base(options)
    {
    }

    public DbSet<PlaceEntity> Places => Set<PlaceEntity>();
    public DbSet<ConnectionEntity> Connections => Set<ConnectionEntity>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<PlaceEntity>(e =>
        {
            e.ToTable("Places");
            e.HasKey(p => p.Id);
            e.HasIndex(p => p.HubType);
        });

        modelBuilder.Entity<ConnectionEntity>(e =>
        {
            e.ToTable("Connections");
            e.HasKey(c => c.Id);

            e.HasOne(c => c.FromPlace)
                .WithMany(p => p.OutgoingConnections)
                .HasForeignKey(c => c.FromPlaceId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasOne(c => c.ToPlace)
                .WithMany(p => p.IncomingConnections)
                .HasForeignKey(c => c.ToPlaceId)
                .OnDelete(DeleteBehavior.Restrict);

            e.HasIndex(c => c.FromPlaceId);
            e.HasIndex(c => c.ToPlaceId);
        });
    }
}
