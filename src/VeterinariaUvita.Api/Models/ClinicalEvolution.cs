namespace VeterinariaUvita.Api.Models;

/// <summary>US-301: cambio en el estado de salud del paciente, ligado a una consulta.</summary>
public class ClinicalEvolution : BaseEntity
{
    public DateTime Date { get; set; } = DateTime.UtcNow;

    public string Description { get; set; } = string.Empty;

    /// <summary>Veterinario o persona que registra la evolución.</summary>
    public string Responsible { get; set; } = string.Empty;

    public int PetId { get; set; }
    public Pet? Pet { get; set; }

    /// <summary>Consulta asociada a la evolución.</summary>
    public int MedicalRecordId { get; set; }
    public MedicalRecord? MedicalRecord { get; set; }
}
