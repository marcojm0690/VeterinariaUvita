using System.ComponentModel.DataAnnotations;

namespace VeterinariaUvita.Api.Dtos;

public class ClinicalEvolutionRequest
{
    [Range(1, int.MaxValue)]
    public int MedicalRecordId { get; set; }

    [Required]
    public DateTime Date { get; set; }

    [Required]
    [StringLength(150)]
    public string Responsible { get; set; } = string.Empty;

    [Required]
    [StringLength(2000)]
    public string Description { get; set; } = string.Empty;
}

public record ClinicalEvolutionResponse(
    int Id,
    int PetId,
    int MedicalRecordId,
    DateTime Date,
    string Responsible,
    string Description
);
