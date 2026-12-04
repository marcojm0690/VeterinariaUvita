using System.Net;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Tests;

/// <summary>US-308: adjuntar documentos e imágenes al expediente.</summary>
public sealed class DocumentsApiTests : IDisposable
{
    private const int FiveMegabytes = 5 * 1024 * 1024;

    private static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    private static readonly byte[] Pdf = Encoding.ASCII.GetBytes("%PDF-1.7 examen de prueba");
    private static readonly byte[] Jpg = [0xFF, 0xD8, 0xFF, 0xE0, 1, 2, 3];
    private static readonly byte[] Png = [0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A, 1, 2];

    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public DocumentsApiTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private async Task<int> CreatePetAsync(string name = "Firulais")
    {
        var owners = await _client.GetFromJsonAsync<List<OwnerResponse>>("/api/owners", Json);
        var response = await _client.PostAsJsonAsync("/api/pets",
            new { name, species = "Perro", ownerId = owners![0].Id });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<PetResponse>(Json))!.Id;
    }

    private Task<HttpResponseMessage> UploadAsync(
        int petId, byte[]? content, string fileName = "examen.pdf", string? type = "Exam")
    {
        var form = new MultipartFormDataContent();
        if (type is not null) form.Add(new StringContent(type), "type");
        if (content is not null)
        {
            var file = new ByteArrayContent(content);
            // El tipo que declara el cliente es falso a propósito: la API no debe confiar en él.
            file.Headers.ContentType = new MediaTypeHeaderValue("text/html");
            form.Add(file, "file", fileName);
        }

        return _client.PostAsync($"/api/pets/{petId}/documents", form);
    }

    private async Task<List<DocumentResponse>> ListAsync(int petId) =>
        (await _client.GetFromJsonAsync<List<DocumentResponse>>($"/api/pets/{petId}/documents", Json))!;

    private static async Task AssertRejectedAsync(HttpResponseMessage response, string expectedMessage)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains(expectedMessage, await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("examen.pdf", "application/pdf", "Exam")]
    [InlineData("placa.JPG", "image/jpeg", "XRay")]
    [InlineData("placa.jpeg", "image/jpeg", "Prescription")]
    [InlineData("foto.png", "image/png", "Other")]
    public async Task Upload_AllowedFile_IsStoredWithDetectedContentType(string name, string contentType, string type)
    {
        var petId = await CreatePetAsync();
        var bytes = contentType switch { "application/pdf" => Pdf, "image/jpeg" => Jpg, _ => Png };

        var response = await UploadAsync(petId, bytes, name, type);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var document = (await response.Content.ReadFromJsonAsync<DocumentResponse>(Json))!;
        Assert.Equal(petId, document.PetId);
        Assert.Equal(name, document.FileName);
        Assert.Equal(contentType, document.ContentType);
        Assert.Equal(Enum.Parse<DocumentType>(type), document.Type);
        Assert.Equal(bytes.Length, document.SizeBytes);
        Assert.EndsWith($"/api/documents/{document.Id}", response.Headers.Location!.ToString());

        var byId = await _client.GetFromJsonAsync<DocumentResponse>($"/api/documents/{document.Id}", Json);
        Assert.Equal(document.Id, byId!.Id);
    }

    [Fact]
    public async Task Download_ReturnsSameBytesAsAttachment()
    {
        var petId = await CreatePetAsync();
        var created = (await (await UploadAsync(petId, Pdf, "resultado de sangre.pdf"))
            .Content.ReadFromJsonAsync<DocumentResponse>(Json))!;

        var response = await _client.GetAsync($"/api/documents/{created.Id}/content");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal(Pdf, await response.Content.ReadAsByteArrayAsync());
        Assert.Equal("application/pdf", response.Content.Headers.ContentType!.MediaType);
        Assert.Equal("attachment", response.Content.Headers.ContentDisposition!.DispositionType);
        Assert.Equal("resultado de sangre.pdf", response.Content.Headers.ContentDisposition.FileName!.Trim('"'));
        Assert.Equal("nosniff", response.Headers.GetValues("X-Content-Type-Options").Single());
    }

    [Fact]
    public async Task List_ReturnsOnlyThatPetsFiles_NewestFirst()
    {
        var petId = await CreatePetAsync();
        var otherPetId = await CreatePetAsync("Michi");
        await UploadAsync(petId, Pdf, "primero.pdf");
        await UploadAsync(petId, Png, "segundo.png");
        await UploadAsync(otherPetId, Jpg, "ajeno.jpg");

        var documents = await ListAsync(petId);

        Assert.Equal(["segundo.png", "primero.pdf"], documents.Select(d => d.FileName));
        Assert.All(documents, d => Assert.NotEqual(default, d.UploadedAt));
    }

    [Fact]
    public async Task UploadDate_IsReportedAsUtc_OnUploadListAndGet()
    {
        var petId = await CreatePetAsync();
        var upload = await (await UploadAsync(petId, Pdf)).Content.ReadFromJsonAsync<JsonElement>();
        var id = upload.GetProperty("id").GetInt32();
        var list = await _client.GetFromJsonAsync<JsonElement>($"/api/pets/{petId}/documents");
        var single = await _client.GetFromJsonAsync<JsonElement>($"/api/documents/{id}");

        foreach (var document in new[] { upload, list[0], single })
            Assert.EndsWith("Z", document.GetProperty("uploadedAt").GetString());
    }

    [Fact]
    public async Task List_PetWithoutFiles_IsEmpty() => Assert.Empty(await ListAsync(await CreatePetAsync()));

    [Fact]
    public async Task UnknownPet_Returns404()
    {
        Assert.Equal(HttpStatusCode.NotFound, (await UploadAsync(999999, Pdf)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync("/api/pets/999999/documents")).StatusCode);
    }

    [Theory]
    [InlineData("/api/documents/999999")]
    [InlineData("/api/documents/999999/content")]
    public async Task UnknownDocument_Returns404(string url) =>
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync(url)).StatusCode);

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("Radiografia")]
    [InlineData("99")]
    public async Task Upload_MissingOrUnknownType_IsRejected(string? type)
    {
        var petId = await CreatePetAsync();

        var response = await UploadAsync(petId, Pdf, type: type);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(await ListAsync(petId));
    }

    [Fact]
    public async Task Upload_WithoutFileOrWithEmptyFile_IsRejected()
    {
        var petId = await CreatePetAsync();

        await AssertRejectedAsync(await UploadAsync(petId, null), "Adjunte un archivo");
        await AssertRejectedAsync(await UploadAsync(petId, []), "Adjunte un archivo");
    }

    [Theory]
    [InlineData("virus.exe")]
    [InlineData("notas.txt")]
    [InlineData("sin-extension")]
    [InlineData("imagen-disfrazada.png")] // contenido PDF con extensión de imagen
    public async Task Upload_DisallowedFormat_IsRejected(string name)
    {
        var petId = await CreatePetAsync();

        await AssertRejectedAsync(await UploadAsync(petId, Pdf, name), "Formato no permitido");
        Assert.Empty(await ListAsync(petId));
    }

    [Fact]
    public async Task Upload_TextRenamedToPdf_IsRejected()
    {
        var petId = await CreatePetAsync();
        var html = Encoding.ASCII.GetBytes("<html><script>alert(1)</script></html>");

        await AssertRejectedAsync(await UploadAsync(petId, html, "informe.pdf"), "Formato no permitido");
    }

    [Fact]
    public async Task Upload_SizeLimitIsFiveMegabytesInclusive()
    {
        var petId = await CreatePetAsync();
        var atLimit = new byte[FiveMegabytes];
        Pdf.CopyTo(atLimit, 0);
        var overLimit = new byte[FiveMegabytes + 1];
        Pdf.CopyTo(overLimit, 0);

        Assert.Equal(HttpStatusCode.Created, (await UploadAsync(petId, atLimit)).StatusCode);
        await AssertRejectedAsync(await UploadAsync(petId, overLimit), "tamaño máximo de 5 MB");
        Assert.Single(await ListAsync(petId));
    }

    [Theory]
    [InlineData("../../etc/informe.pdf")]
    [InlineData(@"C:\Users\vet\informe.pdf")]
    public async Task Upload_FileNameWithPath_KeepsOnlyTheName(string name)
    {
        var petId = await CreatePetAsync();

        Assert.Equal(HttpStatusCode.Created, (await UploadAsync(petId, Pdf, name)).StatusCode);

        Assert.Equal("informe.pdf", (await ListAsync(petId)).Single().FileName);
    }

    [Fact]
    public async Task Upload_TooLongFileName_IsRejected()
    {
        var petId = await CreatePetAsync();

        await AssertRejectedAsync(
            await UploadAsync(petId, Pdf, new string('a', 200) + ".pdf"), "nombre del archivo");
    }

    [Fact]
    public async Task DeletingThePet_AlsoDeletesItsDocuments()
    {
        var petId = await CreatePetAsync();
        var created = (await (await UploadAsync(petId, Pdf)).Content.ReadFromJsonAsync<DocumentResponse>(Json))!;

        Assert.Equal(HttpStatusCode.NoContent, (await _client.DeleteAsync($"/api/pets/{petId}")).StatusCode);

        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync($"/api/documents/{created.Id}")).StatusCode);
    }

    [Theory]
    [InlineData("/health")]
    [InlineData("/api/owners")]
    [InlineData("/api/pets")]
    [InlineData("/api/veterinarians")]
    [InlineData("/api/appointments")]
    [InlineData("/api/mascotas")]
    public async Task ExistingEndpoints_StillRespond(string url) =>
        Assert.Equal(HttpStatusCode.OK, (await _client.GetAsync(url)).StatusCode);
}
