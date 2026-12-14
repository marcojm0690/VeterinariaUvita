using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Controllers;

[ApiController]
[Route("api/pets/{petId:int}/follow-ups")]
public class PetFollowUpsController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<List<PetFollowUpResponse>>> GetPending(
        int petId, CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(pet => pet.Id == petId, ct))
            return NotFound();

        var pending = await db.PetFollowUps
            .AsNoTracking()
            .Where(item => item.PetId == petId && item.Status == PetFollowUpStatus.Pending)
            .OrderBy(item => item.FollowUpDate)
            .ThenBy(item => item.Id)
            .Select(item => new PetFollowUpResponse(
                item.Id, item.PetId, item.FollowUpDate, item.Reason, "pending"))
            .ToListAsync(ct);

        return Ok(pending);
    }

    [HttpPost]
    public async Task<ActionResult<PetFollowUpResponse>> Create(
        int petId, CreatePetFollowUpRequest request, CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(pet => pet.Id == petId, ct))
            return NotFound();

        var item = new PetFollowUp
        {
            PetId = petId,
            FollowUpDate = request.FollowUpDate!.Value,
            Reason = request.Reason.Trim()
        };

        db.PetFollowUps.Add(item);
        await db.SaveChangesAsync(ct);

        return StatusCode(StatusCodes.Status201Created, ToResponse(item));
    }

    [HttpPatch("{id:int}/status")]
    public async Task<ActionResult<PetFollowUpResponse>> UpdateStatus(
        int petId, int id, UpdatePetFollowUpStatusRequest request, CancellationToken ct)
    {
        PetFollowUpStatus? status = request.Status.Trim().ToLowerInvariant() switch
        {
            "pending" => PetFollowUpStatus.Pending,
            "completed" => PetFollowUpStatus.Completed,
            _ => null
        };

        if (status is null)
            return BadRequest("El estado debe ser pending o completed.");

        var item = await db.PetFollowUps
            .SingleOrDefaultAsync(item => item.PetId == petId && item.Id == id, ct);
        if (item is null)
            return NotFound();

        item.Status = status.Value;
        await db.SaveChangesAsync(ct);

        return Ok(ToResponse(item));
    }

    private static PetFollowUpResponse ToResponse(PetFollowUp item) =>
        new(item.Id, item.PetId, item.FollowUpDate, item.Reason,
            item.Status == PetFollowUpStatus.Pending ? "pending" : "completed");
}

public record CreatePetFollowUpRequest(
    [Required] DateOnly? FollowUpDate,
    [Required, StringLength(500)] string Reason);

public record UpdatePetFollowUpStatusRequest(
    [Required] string Status);

public record PetFollowUpResponse(
    int Id, int PetId, DateOnly FollowUpDate, string Reason, string Status);
