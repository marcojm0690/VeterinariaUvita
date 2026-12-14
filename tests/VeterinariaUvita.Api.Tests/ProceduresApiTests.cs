using System.Net;
using System.Net.Http.Json;
using VeterinariaUvita.Api.Dtos;
using VeterinariaUvita.Api.Models;

namespace VeterinariaUvita.Api.Tests;

/// <summary>US-307: procedimientos veterinarios.</summary>
public sealed class ProceduresApiTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public ProceduresApiTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private Task<HttpResponseMessage> PostAsync(int petId, int veterinarianId, DateTime date,
        string name = "Esterilización", string type = "Sterilization", string? notes = null) =>
        _client.PostAsJsonAsync($"/api/pets/{petId}/procedures",
            new { veterinarianId, type, name, date, notes });

    private async Task<List<ProcedureResponse>> ListAsync(int petId) =>
        (await _client.GetFromJsonAsync<List<ProcedureResponse>>(
            $"/api/pets/{petId}/procedures", ClinicalTestData.Json))!;

    [Fact]
    public async Task Create_StoresProcedureWithTypeAsText()
    {
        var petId = await _client.CreatePetAsync();
        var vetId = await _client.GetVeterinarianIdAsync();

        var response = await PostAsync(petId, vetId, new DateTime(2026, 12, 5),
            "  Esterilización  ", "Sterilization", "Sin complicaciones");

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        Assert.Contains("\"type\":\"Sterilization\"", await response.Content.ReadAsStringAsync());
        var created = await response.ReadAsync<ProcedureResponse>();
        Assert.Equal(petId, created.PetId);
        Assert.Equal(vetId, created.VeterinarianId);
        Assert.Equal(ProcedureType.Sterilization, created.Type);
        Assert.Equal("Esterilización", created.Name);
        Assert.Equal("Sin complicaciones", created.Notes);
    }

    [Fact]
    public async Task List_ReturnsOnlyThatPetsProcedures_NewestFirst()
    {
        var petId = await _client.CreatePetAsync();
        var otherPetId = await _client.CreatePetAsync("Michi");
        var vetId = await _client.GetVeterinarianIdAsync();
        await PostAsync(petId, vetId, new DateTime(2026, 10, 1), "Limpieza", "DentalCleaning");
        await PostAsync(petId, vetId, new DateTime(2026, 12, 1), "Cirugía", "Surgery");
        await PostAsync(otherPetId, vetId, new DateTime(2026, 11, 1), "Ajeno", "Other");

        var list = await ListAsync(petId);

        Assert.Equal(["Cirugía", "Limpieza"], list.Select(p => p.Name));
    }

    [Fact]
    public async Task List_PetWithoutProcedures_ReturnsEmptyList()
    {
        Assert.Empty(await ListAsync(await _client.CreatePetAsync()));
    }

    [Fact]
    public async Task UnknownPet_Returns404()
    {
        Assert.Equal(HttpStatusCode.NotFound,
            (await _client.GetAsync("/api/pets/9999/procedures")).StatusCode);
    }

    [Fact]
    public async Task Create_UnknownVeterinarian_IsRejected()
    {
        var petId = await _client.CreatePetAsync();

        var response = await PostAsync(petId, 9999, new DateTime(2026, 12, 1));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_FutureDate_IsRejected()
    {
        var petId = await _client.CreatePetAsync();
        var vetId = await _client.GetVeterinarianIdAsync();

        var response = await PostAsync(petId, vetId, DateTime.UtcNow.Date.AddDays(2));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Delete_RemovesProcedure()
    {
        var petId = await _client.CreatePetAsync();
        var vetId = await _client.GetVeterinarianIdAsync();
        var created = await (await PostAsync(petId, vetId, new DateTime(2026, 12, 1)))
            .ReadAsync<ProcedureResponse>();

        var response = await _client.DeleteAsync($"/api/procedures/{created.Id}");

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Empty(await ListAsync(petId));
    }
}
