using System.ComponentModel.DataAnnotations;
using RouteWise.Core.Domain;

namespace RouteWise.Infrastructure.Persistence.Entities;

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

    [MaxLength(192)]
    public string? Address { get; set; }

    public HubType HubType { get; set; } = HubType.ExactLocation;

    public double Latitude { get; set; }
    public double Longitude { get; set; }

    public ICollection<ConnectionEntity> OutgoingConnections { get; set; } = new List<ConnectionEntity>();
    public ICollection<ConnectionEntity> IncomingConnections { get; set; } = new List<ConnectionEntity>();
}
