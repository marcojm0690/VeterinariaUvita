namespace VeterinariaUvita.Api.Models;

/// <summary>US-307: procedimiento veterinario realizado a una mascota.</summary>
public class Procedure : BaseEntity
{
    public ProcedureType Type { get; set; } = ProcedureType.Other;

    public string Name { get; set; } = string.Empty;

    public DateTime Date { get; set; } = DateTime.UtcNow;

    public string? Notes { get; set; }

    public int PetId { get; set; }
    public Pet? Pet { get; set; }

    /// <summary>Veterinario responsable del procedimiento.</summary>
    public int VeterinarianId { get; set; }
    public Veterinarian? Veterinarian { get; set; }
}
