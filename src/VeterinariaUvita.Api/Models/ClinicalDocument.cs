namespace VeterinariaUvita.Api.Models;

/// <summary>Documento o imagen adjunta al expediente de un paciente (US-308).</summary>
public class ClinicalDocument : BaseEntity
{
    public DocumentType Type { get; set; }
    public string FileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long SizeBytes { get; set; }

    // El archivo se guarda en la base de datos: así se respalda y se borra junto con el paciente.
    public byte[] Content { get; set; } = [];

    public int PetId { get; set; }
    public Pet? Pet { get; set; }
}
