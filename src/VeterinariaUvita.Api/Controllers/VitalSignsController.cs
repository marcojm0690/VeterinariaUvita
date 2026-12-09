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
        var petExists = await db.Pets.AnyAsync(p => p.Id == petId, ct);

        if (!petExists)
            return NotFound("El paciente no existe.");

        var date = request.Date.HasValue
            ? NormalizeToUtc(request.Date.Value)
            : DateTime.UtcNow;

        if (date > DateTime.UtcNow.AddMinutes(5))
            return BadRequest("La fecha no puede ser futura.");


        MedicalRecord? medicalRecord = null;

        if (request.MedicalRecordId.HasValue)
        {
            medicalRecord = await db.MedicalRecords
                .FirstOrDefaultAsync(
                    m => m.Id == request.MedicalRecordId.Value &&
                         m.PetId == petId, ct);

            if (medicalRecord is null)
                return BadRequest(
                    "El registro clínico no existe o no pertenece al paciente.");
        }
        else
        {
            medicalRecord = await db.MedicalRecords
                .Where(m => m.PetId == petId)
                .OrderByDescending(m => m.Date)
                .FirstOrDefaultAsync(ct);
        }

        if (medicalRecord is null)
        {
            medicalRecord = new MedicalRecord
            {
                Date = date,
                Diagnosis = "Control de signos vitales",
                Notes = "Expediente creado automáticamente.",
                PetId = petId
            };

            db.MedicalRecords.Add(medicalRecord);
            await db.SaveChangesAsync(ct);
        }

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
            MedicalRecordId = medicalRecord.Id
        };

        db.VitalSigns.Add(vitalSign);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(
            nameof(GetById),
            new { id = vitalSign.Id },
            ToResponse(vitalSign));
    }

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
            .ToListAsync(ct);

        return Ok(signos.Select(ToResponse).ToList());
    }


    [HttpPut("{id:int}")]
    public async Task<ActionResult<VitalSignResponse>> Update(
        int id,
        VitalSignRequest request,
        CancellationToken ct)
    {
        var vitalSign = await db.VitalSigns
            .FirstOrDefaultAsync(v => v.Id == id, ct);

        if (vitalSign is null)
            return NotFound("No se encontró el registro de signos vitales.");

        var date = request.Date.HasValue
            ? NormalizeToUtc(request.Date.Value)
            : NormalizeToUtc(vitalSign.Date);

        if (date > DateTime.UtcNow.AddMinutes(5))
            return BadRequest("La fecha no puede ser futura.");

        vitalSign.Date = date;
        vitalSign.WeightKg = request.WeightKg;
        vitalSign.TemperatureC = request.TemperatureC;
        vitalSign.HeartRate = request.HeartRate;
        vitalSign.RespiratoryRate = request.RespiratoryRate;
        vitalSign.Notes = string.IsNullOrWhiteSpace(request.Notes)
            ? null
            : request.Notes.Trim();

        await db.SaveChangesAsync(ct);

        return Ok(ToResponse(vitalSign));
    }

    // DELETE /api/vital-signs/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(
        int id,
        CancellationToken ct)
    {
        var vitalSign = await db.VitalSigns
            .FirstOrDefaultAsync(v => v.Id == id, ct);

        if (vitalSign is null)
            return NotFound("No se encontró el registro de signos vitales.");

        db.VitalSigns.Remove(vitalSign);
        await db.SaveChangesAsync(ct);

        return NoContent();
    }

    private static DateTime NormalizeToUtc(DateTime d) => d.Kind switch
    {
        DateTimeKind.Utc => d,
        DateTimeKind.Local => d.ToUniversalTime(),
        _ => DateTime.SpecifyKind(d, DateTimeKind.Utc)
    };

    private static VitalSignResponse ToResponse(VitalSign v) => new(
        v.Id,
        NormalizeToUtc(v.Date),
        v.WeightKg,
        v.TemperatureC,
        v.HeartRate,
        v.RespiratoryRate,
        v.Notes,
        v.PetId,
        v.MedicalRecordId);
}