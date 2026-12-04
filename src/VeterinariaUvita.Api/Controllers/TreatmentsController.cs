

using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Controllers;

[ApiController]
[Route("api/treatments")]
public class TreatmentsController(AppDbContext db) : ControllerBase
{
    [HttpGet("{id:int}")]
    public async Task<ActionResult<TreatmentResponse>> GetById(
        int id,
        CancellationToken ct)
    {
        var treatment = await db.Treatments
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == id, ct);

        if (treatment is null)
            return NotFound();

        var response = new TreatmentResponse(
            treatment.Id,
            treatment.Name,
            treatment.Instructions,
            treatment.StartDate,
            treatment.EndDate,
            treatment.PetId,
            treatment.MedicalRecordId
        );

        return Ok(response);
    }
    
[HttpPost("/api/pets/{petId:int}/treatments")]
public async Task<ActionResult<TreatmentResponse>> Create(
    int petId,
    TreatmentRequest request,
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

    if (string.IsNullOrWhiteSpace(request.Name) ||
        string.IsNullOrWhiteSpace(request.Instructions))
        return BadRequest("El nombre y las indicaciones son obligatorios.");

    if (request.StartDate == default)
        return BadRequest("La fecha de inicio es obligatoria.");

    if (request.EndDate.HasValue &&
        request.EndDate.Value < request.StartDate)
        return BadRequest("La fecha de finalización no puede ser anterior al inicio.");

    var treatment = new Treatment
    {
        Name = request.Name.Trim(),
        Instructions = request.Instructions.Trim(),
        StartDate = request.StartDate,
        EndDate = request.EndDate,
        PetId = petId,
        MedicalRecordId = request.MedicalRecordId
    };

    db.Treatments.Add(treatment);
    await db.SaveChangesAsync(ct);

    var response = new TreatmentResponse(
        treatment.Id,
        treatment.Name,
        treatment.Instructions,
        treatment.StartDate,
        treatment.EndDate,
        treatment.PetId,
        treatment.MedicalRecordId
    );

    return CreatedAtAction(
        nameof(GetById),
        new { id = treatment.Id },
        response);
}



}
