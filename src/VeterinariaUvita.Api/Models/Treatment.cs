

namespace VeterinariaUvita.Api.Models;

public class Treatment : BaseEntity
{
    public string Name { get; set; } = string.Empty;

    public string Instructions { get; set; } = string.Empty;

    public DateTime StartDate { get; set; }

    public DateTime? EndDate { get; set; }

    public int PetId { get; set; }

    public Pet? Pet { get; set; }


    public int MedicalRecordId { get; set; }

    public MedicalRecord? MedicalRecord { get; set; }

}
