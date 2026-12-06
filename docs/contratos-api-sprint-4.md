# Sprint 4: formatos de API

Para que las pantallas y las API del equipo encajen. Las fechas usan el formato ISO 8601.

## Documentos e imágenes (US-308): implementado

Para la pantalla (#265) y las pruebas (#266).

| Método y ruta | Uso | Respuesta |
| --- | --- | --- |
| `POST /api/pets/{petId}/documents` | Subir un archivo (`multipart/form-data` con `file` y `type`) | 201, 400 o 404 |
| `GET /api/pets/{petId}/documents` | Lista del paciente, del más reciente al más antiguo | 200 o 404 |
| `GET /api/documents/{id}` | Datos de un documento | 200 o 404 |
| `GET /api/documents/{id}/content` | Descargar el archivo | 200 o 404 |

- `type`: `Exam` (examen), `XRay` (radiografía), `Prescription` (receta) u `Other` (otro).
- Formatos: PDF, JPG y PNG. Se revisan la extensión y el contenido.
- Tamaño máximo: 5 MB. Sobre 30 MB, el servidor responde con un mensaje técnico en inglés, por lo que la pantalla debe validar el tamaño antes de enviar.
- Los archivos se guardan en la base de datos y se borran al eliminar la mascota.

```json
{
  "id": 1,
  "type": "Exam",
  "fileName": "hemograma.pdf",
  "contentType": "application/pdf",
  "sizeBytes": 1009,
  "uploadedAt": "2026-12-04T21:23:21Z",
  "petId": 1
}
```

## Evolución clínica (US-301): propuesta para la API (#240)

La pantalla ya usa este formato. Las rutas son las de la tarea #240; los nombres de los campos son una propuesta.

- `GET /api/pets/{petId}/evolutions`: lista de evoluciones (vacía si no hay).
- `POST /api/pets/{petId}/evolutions`: crea una y la devuelve.

```json
{
  "id": 1,
  "petId": 1,
  "medicalRecordId": 3,
  "date": "2026-12-04",
  "responsible": "Dra. Mora",
  "description": "Come mejor"
}
```

En el `POST` no se envían `id` ni `petId`. Máximos: `responsible` 150 caracteres y `description` 2000. La API debe validar que la consulta pertenezca al paciente.

## Resumen clínico (US-312): propuesta para la API (#276)

La pantalla ya usa este formato.

`GET /api/pets/{petId}/clinical-summary`

```json
{
  "allergies": [{ "description": "Penicilina", "notes": "Reacción grave", "date": "2026-03-10" }],
  "history": [{ "description": "Cirugía de cadera", "date": "2025-08-01" }],
  "vaccines": [{ "name": "Rabia", "date": "2026-02-01" }],
  "activeTreatments": [{ "name": "Amoxicilina", "instructions": "Cada 12 horas", "startDate": "2026-11-30" }],
  "recentConsultations": [{ "diagnosis": "Otitis externa", "date": "2026-11-28" }]
}
```

- Las cinco listas siempre se incluyen, aunque estén vacías.
- Los datos del paciente y del propietario no van aquí: la pantalla usa las API existentes.
- `activeTreatments` usa los mismos nombres de campo que la API de tratamientos (US-305).

## Procedimientos veterinarios (US-307): propuesta para la API (#261)

La pantalla (#262) ya usa este formato. Se muestra en el detalle de la mascota, debajo de la evolución clínica.

- `GET /api/pets/{petId}/procedures`: lista de procedimientos (vacía si no hay). 404 si la mascota no existe.
- `POST /api/pets/{petId}/procedures`: crea uno y lo devuelve (201).

```json
{
  "id": 1,
  "petId": 1,
  "veterinarianId": 2,
  "type": "Surgery",
  "name": "Esterilización",
  "date": "2026-12-05",
  "notes": "Sin complicaciones"
}
```

- `type`: `Surgery` (cirugía), `Vaccination` (vacunación), `DentalCleaning` (limpieza dental), `Sterilization` (esterilización) u `Other` (otro). Como texto, igual que `Status` de las citas.
- En el `POST` no se envían `id` ni `petId`. `notes` es opcional y puede ser `null`.
- Máximos: `name` 150 caracteres y `notes` 2000.
- La API debe validar que `veterinarianId` exista y que `date` no sea futura.
