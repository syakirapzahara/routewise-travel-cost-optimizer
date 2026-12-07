using Microsoft.EntityFrameworkCore;
using RouteWise.Infrastructure.Entities;

namespace RouteWise.Infrastructure.Persistence;

/// <summary>
/// EF Core database context. Maps the Place and Connection entities to
/// SQL Server tables and sets up their keys, indexes and relationships.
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
        });

        modelBuilder.Entity<ConnectionEntity>(e =>
        {
            e.ToTable("Connections");
            e.HasKey(c => c.Id);

            // One place has many outgoing connections.
            e.HasOne(c => c.FromPlace)
                .WithMany(p => p.ConnectionsFrom)
                .HasForeignKey(c => c.FromPlaceId)
                .OnDelete(DeleteBehavior.Restrict);

            // The planner always looks up legs leaving a place, so index that.
            e.HasIndex(c => c.FromPlaceId);
        });
    }
}
