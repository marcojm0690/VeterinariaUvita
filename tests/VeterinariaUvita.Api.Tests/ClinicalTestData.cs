using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using VeterinariaUvita.Api.Dtos;

namespace VeterinariaUvita.Api.Tests;

/// <summary>Datos de apoyo para las pruebas clínicas: mascotas, consultas y veterinarios.</summary>
internal static class ClinicalTestData
{
    public static readonly JsonSerializerOptions Json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter() }
    };

    public static async Task<int> CreatePetAsync(this HttpClient client, string name = "Firulais")
    {
        var owners = await client.GetFromJsonAsync<List<OwnerResponse>>("/api/owners", Json);
        var response = await client.PostAsJsonAsync("/api/pets",
            new { name, species = "Perro", ownerId = owners![0].Id });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<PetResponse>(Json))!.Id;
    }

    public static async Task<int> CreateMedicalRecordAsync(this HttpClient client, int petId)
    {
        var response = await client.PostAsJsonAsync("/api/medical-records",
            new { petId, diagnosis = "Control general", date = DateTime.UtcNow.AddDays(-1) });
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<MedicalRecordResponse>(Json))!.Id;
    }

    public static async Task<int> GetVeterinarianIdAsync(this HttpClient client)
    {
        var vets = await client.GetFromJsonAsync<List<VeterinarianResponse>>("/api/veterinarians", Json);
        return vets![0].Id;
    }

    public static async Task<T> ReadAsync<T>(this HttpResponseMessage response) =>
        (await response.Content.ReadFromJsonAsync<T>(Json))!;
}
