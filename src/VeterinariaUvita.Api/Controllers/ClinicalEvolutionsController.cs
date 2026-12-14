using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Controllers;

/// <summary>US-301: evolución clínica del paciente.</summary>
[ApiController]
[Route("api/pets/{petId:int}/evolutions")]
public class ClinicalEvolutionsController(AppDbContext db) : ControllerBase
{
    // GET /api/pets/{petId}/evolutions
    [HttpGet]
    public async Task<ActionResult<List<ClinicalEvolutionResponse>>> GetByPet(
        int petId,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        var evoluciones = await db.ClinicalEvolutions
            .AsNoTracking()
            .Where(e => e.PetId == petId)
            .OrderByDescending(e => e.Date)
            .ThenByDescending(e => e.Id)
            .Select(e => new ClinicalEvolutionResponse(
                e.Id,
                e.PetId,
                e.MedicalRecordId,
                e.Date,
                e.Responsible,
                e.Description))
            .ToListAsync(ct);

        return Ok(evoluciones);
    }

    // POST /api/pets/{petId}/evolutions
    [HttpPost]
    public async Task<ActionResult<ClinicalEvolutionResponse>> Create(
        int petId,
        ClinicalEvolutionRequest request,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        if (!await db.MedicalRecords.AnyAsync(
                m => m.Id == request.MedicalRecordId &&
                    m.PetId == petId, ct))
        {
            return BadRequest(
                "La consulta no existe o no pertenece al paciente.");
        }

        if (string.IsNullOrWhiteSpace(request.Description) ||
            string.IsNullOrWhiteSpace(request.Responsible))
            return BadRequest("La descripción y el responsable son obligatorios.");

        if (request.Date == default)
            return BadRequest("La fecha es obligatoria.");

        if (request.Date.Date > DateTime.UtcNow.Date)
            return BadRequest("La fecha no puede ser futura.");

        var evolucion = new ClinicalEvolution
        {
            Date = request.Date,
            Description = request.Description.Trim(),
            Responsible = request.Responsible.Trim(),
            PetId = petId,
            MedicalRecordId = request.MedicalRecordId
        };

        db.ClinicalEvolutions.Add(evolucion);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(
            nameof(GetByPet),
            new { petId },
            ToResponse(evolucion));
    }

    private static ClinicalEvolutionResponse ToResponse(ClinicalEvolution e) => new(
        e.Id,
        e.PetId,
        e.MedicalRecordId,
        e.Date,
        e.Responsible,
        e.Description);
}
