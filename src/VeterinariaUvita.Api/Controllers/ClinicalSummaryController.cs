using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;

namespace VeterinariaUvita.Api.Controllers;

[ApiController]
[Route("api/pets/{petId:int}/clinical-summary")]
public class ClinicalSummaryController(AppDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<ActionResult<ClinicalSummaryResponse>> GetByPet(
        int petId,
        CancellationToken cancellationToken)
    {
        if (!await db.Pets.AnyAsync(pet => pet.Id == petId, cancellationToken))
        {
            return NotFound();
        }

        var now = DateTime.UtcNow;

        var activeTreatments = await db.Treatments
            .AsNoTracking()
            .Where(treatment => treatment.PetId == petId &&
                (treatment.EndDate == null || treatment.EndDate >= now))
            .OrderByDescending(treatment => treatment.StartDate)
            .ThenByDescending(treatment => treatment.Id)
            .Select(treatment => new ClinicalSummaryTreatment(
                treatment.Name,
                treatment.Instructions,
                treatment.StartDate))
            .ToListAsync(cancellationToken);

        var recentConsultations = await db.MedicalRecords
            .AsNoTracking()
            .Where(record => record.PetId == petId)
            .OrderByDescending(record => record.Date)
            .ThenByDescending(record => record.Id)
            .Take(5)
            .Select(record => new ClinicalSummaryConsultation(record.Diagnosis, record.Date))
            .ToListAsync(cancellationToken);

        var vaccines = await db.Vaccinations
            .AsNoTracking()
            .Where(vaccination => vaccination.PetId == petId)
            .OrderByDescending(vaccination => vaccination.ApplicationDate)
            .ThenByDescending(vaccination => vaccination.Id)
            .Select(vaccination => new ClinicalSummaryVaccine(
                vaccination.VaccineName,
                vaccination.ApplicationDate))
            .ToListAsync(cancellationToken);

        return Ok(new ClinicalSummaryResponse(
            [],
            [],
            vaccines,
            activeTreatments,
            recentConsultations));
    }
}

public record ClinicalSummaryResponse(
    IReadOnlyList<ClinicalSummaryAllergy> Allergies,
    IReadOnlyList<ClinicalSummaryHistory> History,
    IReadOnlyList<ClinicalSummaryVaccine> Vaccines,
    IReadOnlyList<ClinicalSummaryTreatment> ActiveTreatments,
    IReadOnlyList<ClinicalSummaryConsultation> RecentConsultations);

public record ClinicalSummaryAllergy(string Description, string? Notes, DateTime Date);
public record ClinicalSummaryHistory(string Description, DateTime Date);
public record ClinicalSummaryVaccine(string Name, DateTime Date);
public record ClinicalSummaryTreatment(string Name, string Instructions, DateTime StartDate);
public record ClinicalSummaryConsultation(string Diagnosis, DateTime Date);