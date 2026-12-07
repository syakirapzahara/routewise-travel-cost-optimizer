using System.ComponentModel.DataAnnotations;

namespace RouteWise.Infrastructure.Entities;

/// <summary>
/// Database row for a place (station, port, airport, stop). Maps to the
/// Places table. Kept separate from the Core domain record so the storage
/// shape can change without touching the algorithm.
/// </summary>
public class PlaceEntity
{
    [Key]
    [MaxLength(16)]
    public string Id { get; set; } = string.Empty;

    [Required]
    [MaxLength(128)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [MaxLength(64)]
    public string City { get; set; } = string.Empty;

    public double Latitude { get; set; }

    public double Longitude { get; set; }

    public ICollection<ConnectionEntity> ConnectionsFrom { get; set; } = new List<ConnectionEntity>();
}
