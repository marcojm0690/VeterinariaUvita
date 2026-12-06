using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using VeterinariaUvita.Api.Data;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;
using VeterinariaUvita.Api.Services;

namespace VeterinariaUvita.Api.Controllers;

[ApiController]
[Route("api/documents")]
public class DocumentsController(AppDbContext db) : ControllerBase
{
    [HttpPost("/api/pets/{petId:int}/documents")]
    [Consumes("multipart/form-data")]
    public async Task<ActionResult<DocumentResponse>> Upload(
        int petId,
        [FromForm] DocumentUploadRequest request,
        CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        if (request.Type is not { } type || !Enum.IsDefined(type))
            return BadRequest("Indique el tipo de documento: Exam, XRay, Prescription u Other.");

        if (request.File is not { Length: > 0 } file)
            return BadRequest("Adjunte un archivo que no esté vacío.");

        if (file.Length > DocumentRules.MaxSizeBytes)
            return BadRequest("El archivo supera el tamaño máximo de 5 MB.");

        // Se descarta cualquier ruta que venga en el nombre (también con separadores de Windows).
        var fileName = Path.GetFileName(file.FileName.Replace('\\', '/')).Trim();
        if (fileName.Length is 0 or > DocumentRules.MaxFileNameLength)
            return BadRequest($"El nombre del archivo debe tener entre 1 y {DocumentRules.MaxFileNameLength} caracteres.");

        using var buffer = new MemoryStream((int)file.Length);
        await file.CopyToAsync(buffer, ct);
        var content = buffer.ToArray();

        var contentType = DocumentRules.DetectContentType(fileName, content);
        if (contentType is null)
            return BadRequest("Formato no permitido. Solo se aceptan archivos PDF, JPG o PNG válidos.");

        var document = new ClinicalDocument
        {
            Type = type,
            FileName = fileName,
            ContentType = contentType,
            SizeBytes = content.Length,
            Content = content,
            PetId = petId
        };

        db.ClinicalDocuments.Add(document);
        await db.SaveChangesAsync(ct);

        return CreatedAtAction(nameof(GetById), new { id = document.Id }, ToResponse(document));
    }

    [HttpGet("/api/pets/{petId:int}/documents")]
    public async Task<ActionResult<IEnumerable<DocumentResponse>>> GetByPet(int petId, CancellationToken ct)
    {
        if (!await db.Pets.AnyAsync(p => p.Id == petId, ct))
            return NotFound("El paciente no existe.");

        // La proyección evita cargar el contenido de los archivos en la lista.
        return await db.ClinicalDocuments.AsNoTracking()
            .Where(d => d.PetId == petId)
            .OrderByDescending(d => d.CreatedAt).ThenByDescending(d => d.Id)
            .Select(d => new DocumentResponse(
                d.Id, d.Type, d.FileName, d.ContentType, d.SizeBytes, AsUtc(d.CreatedAt), d.PetId))
            .ToListAsync(ct);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<DocumentResponse>> GetById(int id, CancellationToken ct)
    {
        var document = await db.ClinicalDocuments.AsNoTracking()
            .Where(d => d.Id == id)
            .Select(d => new DocumentResponse(
                d.Id, d.Type, d.FileName, d.ContentType, d.SizeBytes, AsUtc(d.CreatedAt), d.PetId))
            .FirstOrDefaultAsync(ct);

        return document is null ? NotFound() : document;
    }

    [HttpGet("{id:int}/content")]
    public async Task<IActionResult> Download(int id, CancellationToken ct)
    {
        var document = await db.ClinicalDocuments.AsNoTracking().FirstOrDefaultAsync(d => d.Id == id, ct);
        if (document is null) return NotFound();

        Response.Headers.XContentTypeOptions = "nosniff";
        return File(document.Content, document.ContentType, document.FileName);
    }

    // SQLite no guarda la zona horaria: sin esto la fecha saldría sin "Z" y se leería como hora local.
    private static DateTime AsUtc(DateTime value) => DateTime.SpecifyKind(value, DateTimeKind.Utc);

    private static DocumentResponse ToResponse(ClinicalDocument d) =>
        new(d.Id, d.Type, d.FileName, d.ContentType, d.SizeBytes, d.CreatedAt, d.PetId);
}
