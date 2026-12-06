using System.Text.Json.Serialization;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;
using Scalar.AspNetCore;
using VeterinariaUvita.Api.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseSqlite(builder.Configuration.GetConnectionString("Default")));

builder.Services.AddControllers()
    .AddJsonOptions(o => o.JsonSerializerOptions.Converters.Add(new JsonStringEnumConverter()));

builder.Services.AddProblemDetails();
builder.Services.AddOpenApi();

var allowedOrigins = builder.Configuration.GetSection("Cors:AllowedOrigins").Get<string[]>() ?? [];
builder.Services.AddCors(options =>
    options.AddDefaultPolicy(policy => policy
        .WithOrigins(allowedOrigins)
        .AllowAnyHeader()
        .AllowAnyMethod()));

var app = builder.Build();
Console.WriteLine("Directorio actual: " + Directory.GetCurrentDirectory());
Console.WriteLine("Directorio aplicación: " + AppContext.BaseDirectory);

Console.WriteLine("Base de datos: " +
    app.Services.CreateScope()
        .ServiceProvider
        .GetRequiredService<AppDbContext>()
        .Database.GetDbConnection()
        .DataSource);
app.UseExceptionHandler();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

// Crea la carpeta del archivo SQLite si no existe (en Azure: /home/data, almacenamiento persistente)
var dataSource = new SqliteConnectionStringBuilder(
    builder.Configuration.GetConnectionString("Default")).DataSource;
var dataDir = Path.GetDirectoryName(Path.GetFullPath(dataSource));
if (!string.IsNullOrEmpty(dataDir)) Directory.CreateDirectory(dataDir);

// Aplica migraciones y datos iniciales en todos los ambientes (el seeder no duplica datos)
await using (var scope = app.Services.CreateAsyncScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    await db.Database.MigrateAsync();
    await DbSeeder.SeedAsync(db);
}

app.MapGet("/health", () => Results.Ok("ok"));

app.UseCors();
app.UseAuthorization();
app.MapControllers();

app.Run();
