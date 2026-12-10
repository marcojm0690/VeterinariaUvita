namespace VeterinariaUvita.Api.Models;

public enum PetFollowUpStatus
{
    Pending,
    Completed
}

public class PetFollowUp : BaseEntity
{
    public int PetId { get; set; }
    public Pet Pet { get; set; } = null!;
    public DateOnly FollowUpDate { get; set; }
    public string Reason { get; set; } = string.Empty;
    public PetFollowUpStatus Status { get; set; } = PetFollowUpStatus.Pending;
}
