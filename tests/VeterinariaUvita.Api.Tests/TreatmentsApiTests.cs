using System.Net;
using System.Net.Http.Json;
using VeterinariaUvita.Api.Dtos;

namespace VeterinariaUvita.Api.Tests;

/// <summary>Pruebas funcionales del registro de tratamientos (US-305 / US-306).</summary>
public sealed class TreatmentsApiTests : IDisposable
{
    private readonly ApiFactory _factory = new();
    private readonly HttpClient _client;

    public TreatmentsApiTests() => _client = _factory.CreateClient();

    public void Dispose()
    {
        _client.Dispose();
        _factory.Dispose();
    }

    private Task<HttpResponseMessage> PostAsync(int petId, int medicalRecordId,
        DateTime startDate, DateTime? endDate = null,
        string name = "Amoxicilina", string instructions = "250 mg cada 12 horas") =>
        _client.PostAsJsonAsync($"/api/pets/{petId}/treatments",
            new { name, instructions, startDate, endDate, medicalRecordId });

    [Fact]
    public async Task Create_IsLinkedToPetAndConsultation()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);

        var response = await PostAsync(petId, recordId, new DateTime(2026, 12, 1));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.ReadAsync<TreatmentResponse>();
        Assert.Equal(petId, created.PetId);
        Assert.Equal(recordId, created.MedicalRecordId);
    }

    [Fact]
    public async Task Create_StoresInstructionsAndDates()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);
        var start = new DateTime(2026, 12, 1);
        var end = new DateTime(2026, 12, 10);

        var response = await PostAsync(petId, recordId, start, end,
            "  Meloxicam  ", "  0.1 mg/kg una vez al día  ");

        var created = await response.ReadAsync<TreatmentResponse>();
        Assert.Equal("Meloxicam", created.Name);
        Assert.Equal("0.1 mg/kg una vez al día", created.Instructions);
        Assert.Equal(start, created.StartDate);
        Assert.Equal(end, created.EndDate);
    }

    [Fact]
    public async Task Create_EndDateBeforeStartDate_IsRejected()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);

        var response = await PostAsync(petId, recordId,
            new DateTime(2026, 12, 10), new DateTime(2026, 12, 1));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("no puede ser anterior", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Create_SameStartAndEndDate_IsAccepted()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);
        var day = new DateTime(2026, 12, 5);

        var response = await PostAsync(petId, recordId, day, day);

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
    }

    [Fact]
    public async Task Create_MissingStartDate_IsRejected()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);

        var response = await _client.PostAsJsonAsync($"/api/pets/{petId}/treatments",
            new { name = "Amoxicilina", instructions = "Cada 12 horas", medicalRecordId = recordId });

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task Create_ConsultationFromAnotherPet_IsRejected()
    {
        var petId = await _client.CreatePetAsync();
        var otherRecordId = await _client.CreateMedicalRecordAsync(await _client.CreatePetAsync("Michi"));

        var response = await PostAsync(petId, otherRecordId, new DateTime(2026, 12, 1));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Contains("no pertenece al paciente", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Create_UnknownPet_Returns404()
    {
        var response = await PostAsync(9999, 1, new DateTime(2026, 12, 1));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Fact]
    public async Task CreatedTreatment_CanBeQueriedAfterwards()
    {
        var petId = await _client.CreatePetAsync();
        var recordId = await _client.CreateMedicalRecordAsync(petId);
        var created = await (await PostAsync(petId, recordId, new DateTime(2026, 12, 1)))
            .ReadAsync<TreatmentResponse>();

        var byId = await _client.GetFromJsonAsync<TreatmentResponse>(
            $"/api/treatments/{created.Id}", ClinicalTestData.Json);
        var byPet = await _client.GetFromJsonAsync<List<TreatmentResponse>>(
            $"/api/pets/{petId}/treatments", ClinicalTestData.Json);

        Assert.Equal(created, byId);
        Assert.Contains(created, byPet!);
    }

    [Fact]
    public async Task List_ShowsOnlyThatPetsTreatments_NewestFirst()
    {
        var petId = await _client.CreatePetAsync();
        var otherPetId = await _client.CreatePetAsync("Michi");
        var recordId = await _client.CreateMedicalRecordAsync(petId);
        var otherRecordId = await _client.CreateMedicalRecordAsync(otherPetId);
        await PostAsync(petId, recordId, new DateTime(2026, 10, 1), name: "Antiguo");
        await PostAsync(petId, recordId, new DateTime(2026, 12, 1), name: "Reciente");
        await PostAsync(otherPetId, otherRecordId, new DateTime(2026, 11, 1), name: "Ajeno");

        var list = await _client.GetFromJsonAsync<List<TreatmentResponse>>(
            $"/api/pets/{petId}/treatments", ClinicalTestData.Json);

        Assert.Equal(["Reciente", "Antiguo"], list!.Select(t => t.Name));
    }
}
