
using System.ComponentModel.DataAnnotations;

namespace VeterinariaUvita.Api.Dtos;

public class TreatmentRequest
{
    [Required]
    [StringLength(200)]
    public string Name { get; set; } = string.Empty;

    [Required]
    [StringLength(2000)]
    public string Instructions { get; set; } = string.Empty;

    [Required]
    public DateTime StartDate { get; set; }

    public DateTime? EndDate { get; set; }

    [Range(1, int.MaxValue)]
    public int MedicalRecordId { get; set; }

}

public record TreatmentResponse(
    int Id,
    string Name,
    string Instructions,
    DateTime StartDate,
    DateTime? EndDate,
    int PetId,
    int MedicalRecordId
);
