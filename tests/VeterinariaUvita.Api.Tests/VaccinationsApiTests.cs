using System.Net;
using System.Net.Http.Json;
using VeterinariaUvita.Api.Dtos;

namespace VeterinariaUvita.Api.Tests;

/// <summary>Pruebas funcionales del historial de vacunación (US-303).</summary>
public sealed class VaccinationsApiTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public VaccinationsApiTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private async Task PostAsync(int petId, string vaccineName, DateTime applicationDate)
    {
        var response = await _client.PostAsJsonAsync($"/api/pets/{petId}/vaccinations",
            new { vaccineName, applicationDate });
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    private async Task<List<VaccinationResponse>> ListAsync(int petId) =>
        (await _client.GetFromJsonAsync<List<VaccinationResponse>>(
            $"/api/pets/{petId}/vaccinations", ClinicalTestData.Json))!;

    [Fact]
    public async Task History_IsInChronologicalOrder_NewestFirst()
    {
        var petId = await _client.CreatePetAsync();
        await PostAsync(petId, "Parvovirus", new DateTime(2026, 3, 10));
        await PostAsync(petId, "Rabia", new DateTime(2026, 9, 1));
        await PostAsync(petId, "Moquillo", new DateTime(2025, 12, 20));

        var history = await ListAsync(petId);

        Assert.Equal(["Rabia", "Parvovirus", "Moquillo"], history.Select(v => v.VaccineName));
        Assert.True(history.Zip(history.Skip(1)).All(p => p.First.ApplicationDate >= p.Second.ApplicationDate));
    }

    [Fact]
    public async Task History_PetWithoutVaccines_ReturnsEmptyList()
    {
        var petId = await _client.CreatePetAsync();

        var response = await _client.GetAsync($"/api/pets/{petId}/vaccinations");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Empty(await response.ReadAsync<List<VaccinationResponse>>());
    }

    [Fact]
    public async Task History_ShowsOnlySelectedPetsVaccines()
    {
        var petId = await _client.CreatePetAsync();
        var otherPetId = await _client.CreatePetAsync("Michi");
        await PostAsync(petId, "Rabia", new DateTime(2026, 9, 1));
        await PostAsync(otherPetId, "Triple felina", new DateTime(2026, 9, 2));
        await PostAsync(otherPetId, "Leucemia felina", new DateTime(2026, 9, 3));

        var history = await ListAsync(petId);
        var otherHistory = await ListAsync(otherPetId);

        Assert.Equal(["Rabia"], history.Select(v => v.VaccineName));
        Assert.All(history, v => Assert.Equal(petId, v.PetId));
        Assert.Equal(2, otherHistory.Count);
        Assert.All(otherHistory, v => Assert.Equal(otherPetId, v.PetId));
    }

    [Fact]
    public async Task History_UnknownPet_Returns404()
    {
        var response = await _client.GetAsync("/api/pets/9999/vaccinations");

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }
}
