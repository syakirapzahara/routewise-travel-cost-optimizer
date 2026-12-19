using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using RouteWise.Core.Domain;

namespace RouteWise.Infrastructure.Persistence.Entities;

public class ConnectionEntity
{
    [Key]
    public int Id { get; set; }

    [Required]
    [MaxLength(16)]
    public string FromPlaceId { get; set; } = string.Empty;

    [Required]
    [MaxLength(16)]
    public string ToPlaceId { get; set; } = string.Empty;

    public TransportMode Mode { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal? FareRupiah { get; set; }

    [Column(TypeName = "decimal(12,2)")]
    public decimal? ContinuationFareRupiah { get; set; }

    [MaxLength(32)]
    public string? FareSystem { get; set; }

    public int DurationMinutes { get; set; }

    public DataQuality FareQuality { get; set; }

    [MaxLength(200)]
    public string? Note { get; set; }

    public PlaceEntity? FromPlace { get; set; }
    public PlaceEntity? ToPlace { get; set; }
}
