namespace VeterinariaUvita.Api.Services;

/// <summary>Formatos y tamaño permitidos para los adjuntos (US-308.2).</summary>
public static class DocumentRules
{
    public const long MaxSizeBytes = 5 * 1024 * 1024;
    public const int MaxFileNameLength = 200;

    private static readonly (string[] Extensions, string ContentType, byte[] Signature)[] Formats =
    [
        ([".pdf"], "application/pdf", "%PDF-"u8.ToArray()),
        ([".jpg", ".jpeg"], "image/jpeg", [0xFF, 0xD8, 0xFF]),
        ([".png"], "image/png", [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A]),
    ];

    /// <summary>
    /// Devuelve el tipo de contenido cuando la extensión y los primeros bytes del archivo coinciden;
    /// null cuando el formato no está permitido.
    /// </summary>
    public static string? DetectContentType(string fileName, ReadOnlySpan<byte> content)
    {
        var extension = Path.GetExtension(fileName).ToLowerInvariant();

        foreach (var format in Formats)
        {
            if (format.Extensions.Contains(extension) && content.StartsWith(format.Signature))
                return format.ContentType;
        }

        return null;
    }
}
