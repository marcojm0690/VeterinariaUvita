using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Controllers;

[ApiController]
[Route("api/vital-signs")]
public class VitalSignsController(AppDbContext db) : ControllerBase
{
    // GET /api/vital-signs/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<VitalSignResponse>> GetById(
        int id,
        CancellationToken ct)
    {
        var vitalSign = await db.VitalSigns
            .AsNoTracking()
            .FirstOrDefaultAsync(v => v.Id == id, ct);

        if (vitalSign is null)
            return NotFound();

        return Ok(ToResponse(vitalSign));
    }

    // POST /api/pets/{petId}/vital-signs
    [HttpPost("/api/pets/{petId:int}/vital-signs")]
    [ProducesResponseType(typeof(VitalSignResponse), StatusCodes.Status201Created)]
    public async Task<ActionResult<VitalSignResponse>> Create(
        int petId,
        VitalSignRequest request,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        if (!await db.MedicalRecords.AnyAsync(
            m => m.Id == request.MedicalRecordId &&
                m.PetId == petId, ct))
        {
            return BadRequest(
                "El registro clínico no existe o no pertenece al paciente.");
        }

        var date = request.Date ?? DateTime.UtcNow;

        if (date > DateTime.UtcNow.AddMinutes(5))
            return BadRequest("La fecha no puede ser futura.");

        var vitalSign = new VitalSign
        {
            Date = date,
            WeightKg = request.WeightKg,
            TemperatureC = request.TemperatureC,
            HeartRate = request.HeartRate,
            RespiratoryRate = request.RespiratoryRate,
            Notes = string.IsNullOrWhiteSpace(request.Notes)
                ? null
                : request.Notes.Trim(),
            PetId = petId,
            MedicalRecordId = request.MedicalRecordId
        };

        db.VitalSigns.Add(vitalSign);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(
            nameof(GetById),
            new { id = vitalSign.Id },
            ToResponse(vitalSign));
    }

    // GET /api/pets/{petId}/vital-signs
    [HttpGet("/api/pets/{petId:int}/vital-signs")]
    public async Task<ActionResult<List<VitalSignResponse>>> GetByPet(
        int petId,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        var signos = await db.VitalSigns
            .AsNoTracking()
            .Where(v => v.PetId == petId)
            .OrderByDescending(v => v.Date)
            .Select(v => new VitalSignResponse(
                v.Id,
                v.Date,
                v.WeightKg,
                v.TemperatureC,
                v.HeartRate,
                v.RespiratoryRate,
                v.Notes,
                v.PetId,
                v.MedicalRecordId))
            .ToListAsync(ct);

        return Ok(signos);
    }

    private static VitalSignResponse ToResponse(VitalSign v) => new(
        v.Id,
        v.Date,
        v.WeightKg,
        v.TemperatureC,
        v.HeartRate,
        v.RespiratoryRate,
        v.Notes,
        v.PetId,
        v.MedicalRecordId);
}