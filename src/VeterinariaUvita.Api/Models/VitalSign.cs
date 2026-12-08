namespace VeterinariaUvita.Api.Models;

public class VitalSign : BaseEntity
{
    public DateTime Date { get; set; } = DateTime.UtcNow;

    /// <summary>Peso en kilogramos.</summary>
    public double WeightKg { get; set; }

    /// <summary>Temperatura en grados Celsius.</summary>
    public double TemperatureC { get; set; }

    /// <summary>Frecuencia cardíaca en latidos por minuto.</summary>
    public int HeartRate { get; set; }

    /// <summary>Frecuencia respiratoria en respiraciones por minuto.</summary>
    public int RespiratoryRate { get; set; }

    public string? Notes { get; set; }

    public int PetId { get; set; }
    public Pet? Pet { get; set; }

    public int MedicalRecordId { get; set; }
    public MedicalRecord? MedicalRecord { get; set; }
}