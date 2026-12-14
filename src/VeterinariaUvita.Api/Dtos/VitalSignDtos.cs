using System.ComponentModel.DataAnnotations;

namespace VeterinariaUvita.Api.Dtos;

public class VitalSignRequest
{
    /// <summary>Si no se envía, se usa la fecha y hora actual (UTC).</summary>
    public DateTime? Date { get; set; }

    [Range(0.01, 200, ErrorMessage = "El peso debe estar entre 0.01 y 200 kg.")]
    public double WeightKg { get; set; }

    [Range(30, 45, ErrorMessage = "La temperatura debe estar entre 30 y 45 °C.")]
    public double TemperatureC { get; set; }

    [Range(1, 400, ErrorMessage = "La frecuencia cardíaca debe estar entre 1 y 400 lpm.")]
    public int HeartRate { get; set; }

    [Range(1, 200, ErrorMessage = "La frecuencia respiratoria debe estar entre 1 y 200 rpm.")]
    public int RespiratoryRate { get; set; }

    [StringLength(1000)]
    public string? Notes { get; set; }

    [Range(1, int.MaxValue)]
    public int? MedicalRecordId { get; set; }
}

public record VitalSignResponse(
    int Id,
    DateTime Date,
    double WeightKg,
    double TemperatureC,
    int HeartRate,
    int RespiratoryRate,
    string? Notes,
    int PetId,
    int MedicalRecordId
);