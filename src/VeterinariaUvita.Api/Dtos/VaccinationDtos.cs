using System.ComponentModel.DataAnnotations;

namespace VeterinariaUvita.Api.Dtos;

public class VaccinationRequest
{
    [Required]
    [StringLength(200)]
    public string VaccineName { get; set; } = string.Empty;

    /// <summary>Si no se envía, se usa la fecha y hora actual (UTC).</summary>
    public DateTime? ApplicationDate { get; set; }

    [StringLength(50)]
    public string? LotNumber { get; set; }

    public DateTime? NextDoseDate { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }

    [Range(1, int.MaxValue)]
    public int? MedicalRecordId { get; set; }

    [Range(1, int.MaxValue)]
    public int? VeterinarianId { get; set; }
}

public record VaccinationResponse(
    int Id,
    string VaccineName,
    DateTime ApplicationDate,
    string? LotNumber,
    DateTime? NextDoseDate,
    string? Notes,
    int PetId,
    int? MedicalRecordId,
    int? VeterinarianId
);