using System.Net;
using System.Net.Http.Json;
using VeterinariaUvita.Api.Dtos;

namespace VeterinariaUvita.Api.Tests;

/// <summary>US-301: evolución clínica del paciente.</summary>
public sealed class ClinicalEvolutionsApiTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public ClinicalEvolutionsApiTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private Task<HttpResponseMessage> PostAsync(int petId, int medicalRecordId, DateTime date,
        string description = "Come mejor", string responsible = "Dra. Mora") =>
        _client.PostAsJsonAsync($"/api/pets/{petId}/evolutions",
            new { medicalRecordId, date, description, responsible });

    private async Task<List<ClinicalEvolutionResponse>> ListAsync(int petId) =>
        (await _client.GetFromJsonAsync<List<ClinicalEvolutionResponse>>(
            $"/api/pets/{petId}/evolutions", ClinicalTestData.Json))!;

    [Fact]
    public async Task Create_StoresEvolutionLinkedToPetAndConsultation()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);

        var response = await PostAsync(petId, recordId, new DateTime(2026, 12, 4), "  Come mejor  ", " Dra. Mora ");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.ReadAsync<ClinicalEvolutionResponse>();
        Assert.Equal(petId, created.PetId);
        Assert.Equal(recordId, created.MedicalRecordId);
        Assert.Equal("Come mejor", created.Description);
        Assert.Equal("Dra. Mora", created.Responsible);
        Assert.Equal(new DateTime(2026, 12, 4), created.Date.Date);
    }

    [Fact]
    public async Task List_ReturnsOnlyThatPetsEvolutions_NewestFirst()
    {
        var petId = await _client.CreatePetAsync();
        var otherPetId = await _client.CreatePetAsync("Michi");
        var recordId = await _client.CreateMedicalRecordAsync(petId);
        var otherRecordId = await _client.CreateMedicalRecordAsync(otherPetId);
        await PostAsync(petId, recordId, new DateTime(2026, 11, 1), "Primera");
        await PostAsync(petId, recordId, new DateTime(2026, 12, 1), "Tercera");
        await PostAsync(petId, recordId, new DateTime(2026, 11, 15), "Segunda");
        await PostAsync(otherPetId, otherRecordId, new DateTime(2026, 12, 2), "Ajena");

        var evolutions = await ListAsync(petId);

        Assert.Equal(["Tercera", "Segunda", "Primera"], evolutions.Select(e => e.Description));
    }

    [Fact]
    public async Task List_PetWithoutEvolutions_ReturnsEmptyList()
    {
        var petId = await _client.CreatePetAsync();

        Assert.Empty(await ListAsync(petId));
    }

    [Fact]
    public async Task UnknownPet_Returns404()
    {
        Assert.Equal(HttpStatusCode.NotFound,
            (await _client.GetAsync("/api/pets/9999/evolutions")).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound,
            (await PostAsync(9999, 1, DateTime.UtcNow.Date)).StatusCode);
    }

    [Fact]
    public async Task Create_ConsultationFromAnotherPet_IsRejected()
    {
        var petId = await _client.CreatePetAsync();
        var otherRecordId = await _client.CreateMedicalRecordAsync(await _client.CreatePetAsync("Michi"));

        var response = await PostAsync(petId, otherRecordId, DateTime.UtcNow.Date);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("no pertenece al paciente", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("", "Dra. Mora")]
    [InlineData("Come mejor", "")]
    [InlineData("   ", "Dra. Mora")]
    public async Task Create_MissingDescriptionOrResponsible_IsRejected(string description, string responsible)
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);

        var response = await PostAsync(petId, recordId, DateTime.UtcNow.Date, description, responsible);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_FutureDate_IsRejected()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);

        var response = await PostAsync(petId, recordId, DateTime.UtcNow.Date.AddDays(2));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty(await ListAsync(petId));
    }
}
