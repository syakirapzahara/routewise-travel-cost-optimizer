using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using RouteWise.Core.Domain;

namespace RouteWise.Infrastructure.Entities;

/// <summary>
/// Database row for one travel leg between two places. Maps to the
/// Connections table.
/// </summary>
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
    public decimal FareRupiah { get; set; }

    /// <summary>Leg duration stored as whole minutes.</summary>
    public int DurationMinutes { get; set; }

    public DataQuality FareQuality { get; set; }

    [ForeignKey(nameof(FromPlaceId))]
    public PlaceEntity? FromPlace { get; set; }
}
