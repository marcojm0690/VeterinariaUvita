using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Controllers;

[ApiController]
[Route("api/vaccinations")]
public class VaccinationsController(AppDbContext db) : ControllerBase
{
    // GET /api/vaccinations/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<VaccinationResponse>> GetById(
        int id,
        CancellationToken ct)
    {
        var vaccination = await db.Vaccinations
            .AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == id, ct);

        if (vaccination is null)
            return NotFound();

        return Ok(ToResponse(vaccination));
    }

    // POST /api/pets/{petId}/vaccinations
    [HttpPost("/api/pets/{petId:int}/vaccinations")]
    public async Task<ActionResult<VaccinationResponse>> Create(
        int petId,
        VaccinationRequest request,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        if (string.IsNullOrWhiteSpace(request.VaccineName))
            return BadRequest("El nombre de la vacuna es obligatorio.");

        if (request.MedicalRecordId.HasValue &&
            !await db.MedicalRecords.AnyAsync(
                m => m.Id == request.MedicalRecordId.Value &&
                    m.PetId == petId, ct))
        {
            return BadRequest(
                "El registro clínico no existe o no pertenece al paciente.");
        }

        if (request.VeterinarianId.HasValue &&
            !await db.Veterinarians.AnyAsync(
                v => v.Id == request.VeterinarianId.Value, ct))
        {
            return BadRequest("El veterinario no existe.");
        }

        var applicationDate = request.ApplicationDate ?? DateTime.UtcNow;

        if (applicationDate > DateTime.UtcNow.AddMinutes(5))
            return BadRequest("La fecha de aplicación no puede ser futura.");

        if (request.NextDoseDate.HasValue &&
            request.NextDoseDate.Value <= applicationDate)
        {
            return BadRequest(
                "La próxima dosis debe ser posterior a la fecha de aplicación.");
        }

        var vaccination = new Vaccination
        {
            VaccineName = request.VaccineName.Trim(),
            ApplicationDate = applicationDate,
            LotNumber = string.IsNullOrWhiteSpace(request.LotNumber)
                ? null
                : request.LotNumber.Trim(),
            NextDoseDate = request.NextDoseDate,
            Notes = string.IsNullOrWhiteSpace(request.Notes)
                ? null
                : request.Notes.Trim(),
            PetId = petId,
            MedicalRecordId = request.MedicalRecordId,
            VeterinarianId = request.VeterinarianId
        };

        db.Vaccinations.Add(vaccination);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(
            nameof(GetById),
            new { id = vaccination.Id },
            ToResponse(vaccination));
    }

    // GET /api/pets/{petId}/vaccinations
    [HttpGet("/api/pets/{petId:int}/vaccinations")]
    public async Task<ActionResult<List<VaccinationResponse>>> GetByPet(
        int petId,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        var vacunas = await db.Vaccinations
            .AsNoTracking()
            .Where(v => v.PetId == petId)
            .OrderByDescending(v => v.ApplicationDate)
            .Select(v => new VaccinationResponse(
                v.Id,
                v.VaccineName,
                v.ApplicationDate,
                v.LotNumber,
                v.NextDoseDate,
                v.Notes,
                v.PetId,
                v.MedicalRecordId,
                v.VeterinarianId))
            .ToListAsync(ct);

        return Ok(vacunas);
    }

    private static VaccinationResponse ToResponse(Vaccination v) => new(
        v.Id,
        v.VaccineName,
        v.ApplicationDate,
        v.LotNumber,
        v.NextDoseDate,
        v.Notes,
        v.PetId,
        v.MedicalRecordId,
        v.VeterinarianId);
}