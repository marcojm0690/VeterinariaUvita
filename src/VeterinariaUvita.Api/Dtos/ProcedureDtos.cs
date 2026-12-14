using System.ComponentModel.DataAnnotations;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Dtos;

public class ProcedureRequest
{
    [Range(1, int.MaxValue)]
    public int VeterinarianId { get; set; }

    public ProcedureType Type { get; set; } = ProcedureType.Other;

    [Required]
    [StringLength(150)]
    public string Name { get; set; } = string.Empty;

    [Required]
    public DateTime Date { get; set; }

    [StringLength(2000)]
    public string? Notes { get; set; }
}

public record ProcedureResponse(
    int Id,
    int PetId,
    int VeterinarianId,
    ProcedureType Type,
    string Name,
    DateTime Date,
    string? Notes
);
