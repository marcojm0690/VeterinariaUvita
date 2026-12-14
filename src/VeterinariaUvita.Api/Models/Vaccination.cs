namespace VeterinariaUvita.Api.Models;

public class Vaccination : BaseEntity
{
    public string VaccineName { get; set; } = string.Empty;

    public DateTime ApplicationDate { get; set; } = DateTime.UtcNow;

    public string? LotNumber { get; set; }

    /// <summary>Fecha sugerida para la próxima dosis o refuerzo.</summary>
    public DateTime? NextDoseDate { get; set; }

    public string? Notes { get; set; }

    public int PetId { get; set; }
    public Pet? Pet { get; set; }

    /// <summary>Consulta en la que se aplicó la vacuna (opcional).</summary>
    public int? MedicalRecordId { get; set; }
    public MedicalRecord? MedicalRecord { get; set; }

    /// <summary>Veterinario que aplicó la vacuna (opcional).</summary>
    public int? VeterinarianId { get; set; }
    public Veterinarian? Veterinarian { get; set; }
}