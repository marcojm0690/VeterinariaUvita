using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Controllers;

/// <summary>US-307: procedimientos veterinarios.</summary>
[ApiController]
[Route("api/procedures")]
public class ProceduresController(AppDbContext db) : ControllerBase
{
    // GET /api/procedures/{id}
    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProcedureResponse>> GetById(
        int id,
        CancellationToken ct)
    {
        var procedure = await db.Procedures
            .AsNoTracking()
            .FirstOrDefaultAsync(p => p.Id == id, ct);

        if (procedure is null)
            return NotFound();

        return Ok(ToResponse(procedure));
    }

    // GET /api/pets/{petId}/procedures
    [HttpGet("/api/pets/{petId:int}/procedures")]
    public async Task<ActionResult<List<ProcedureResponse>>> GetByPet(
        int petId,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        var procedimientos = await db.Procedures
            .AsNoTracking()
            .Where(p => p.PetId == petId)
            .OrderByDescending(p => p.Date)
            .ThenByDescending(p => p.Id)
            .Select(p => new ProcedureResponse(
                p.Id,
                p.PetId,
                p.VeterinarianId,
                p.Type,
                p.Name,
                p.Date,
                p.Notes))
            .ToListAsync(ct);

        return Ok(procedimientos);
    }

    // POST /api/pets/{petId}/procedures
    [HttpPost("/api/pets/{petId:int}/procedures")]
    public async Task<ActionResult<ProcedureResponse>> Create(
        int petId,
        ProcedureRequest request,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        if (!await db.Veterinarians.AnyAsync(v => v.Id == request.VeterinarianId, ct))
            return BadRequest("El veterinario no existe.");

        if (string.IsNullOrWhiteSpace(request.Name))
            return BadRequest("El nombre del procedimiento es obligatorio.");

        if (request.Date == default)
            return BadRequest("La fecha es obligatoria.");

        if (request.Date.Date > DateTime.UtcNow.Date)
            return BadRequest("La fecha no puede ser futura.");

        var procedure = new Procedure
        {
            Type = request.Type,
            Name = request.Name.Trim(),
            Date = request.Date,
            Notes = string.IsNullOrWhiteSpace(request.Notes)
                ? null
                : request.Notes.Trim(),
            PetId = petId,
            VeterinarianId = request.VeterinarianId
        };

        db.Procedures.Add(procedure);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(
            nameof(GetById),
            new { id = procedure.Id },
            ToResponse(procedure));
    }

    // DELETE /api/procedures/{id}
    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var procedure = await db.Procedures.FindAsync([id], ct);
        if (procedure is null)
            return NotFound();

        db.Procedures.Remove(procedure);
        await db.SaveChangesAsync(ct);
        return NoContent();
    }

    private static ProcedureResponse ToResponse(Procedure p) => new(
        p.Id,
        p.PetId,
        p.VeterinarianId,
        p.Type,
        p.Name,
        p.Date,
        p.Notes);
}
