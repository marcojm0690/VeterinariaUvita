using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Dtos;

public class DocumentUploadRequest
{
    public IFormFile? File { get; set; }
    public DocumentType? Type { get; set; }
}

public record DocumentResponse(
    int Id,
    DocumentType Type,
    string FileName,
    string ContentType,
    long SizeBytes,
    DateTime UploadedAt,
    int PetId);
