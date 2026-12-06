# US-302: casos de prueba de signos vitales

**Tarea:** #245 · **Estado:** casos preparados, **sin ejecutar**. Falta la API (#243) y la pantalla (#244).

**Por acordar antes de ejecutar:** los rangos válidos de temperatura, frecuencia cardíaca, frecuencia respiratoria y peso, y cuáles campos son obligatorios.

**Datos:** dos mascotas ficticias, A y B.

| N.º | Caso | Pasos | Resultado esperado | Resultado obtenido |
| --- | --- | --- | --- | --- |
| 1 | Registro completo | Registrar temperatura, frecuencia cardíaca, frecuencia respiratoria y peso en A | Se guarda y muestra los cuatro valores | Pendiente |
| 2 | Paciente correcto | Registrar en A y revisar B | La medición aparece solo en A | Pendiente |
| 3 | Fecha correcta | Registrar y revisar la fecha y hora | Coinciden con el momento o la fecha indicada, sin corrimiento de zona horaria | Pendiente |
| 4 | Fecha futura | Registrar con fecha de mañana | Se rechaza con un mensaje claro | Pendiente |
| 5 | Límites del rango | Probar el mínimo y el máximo de cada valor | Se aceptan | Pendiente |
| 6 | Fuera de rango | Probar un valor por debajo del mínimo y otro por encima del máximo, en cada campo | Se rechazan; no se guarda nada | Pendiente |
| 7 | Valores no válidos | Probar vacío, texto, negativo y cero | Se rechazan según las reglas acordadas | Pendiente |
| 8 | Decimales | Registrar temperatura 38.5 y peso 4.25 | Se conservan sin redondeo inesperado | Pendiente |
| 9 | Historial | Registrar tres mediciones con distintas fechas | Se listan las tres, ordenadas por fecha | Pendiente |
| 10 | Sin historial | Abrir una mascota sin mediciones | Mensaje de que no hay registros | Pendiente |
| 11 | Paciente inexistente | Consultar y registrar con un identificador que no existe | La API responde 404 | Pendiente |
| 12 | Validación en la API | Enviar un valor fuera de rango directamente a la API, sin la pantalla | La API responde 400 | Pendiente |
| 13 | Persistencia | Recargar la página después de guardar | La medición sigue ahí | Pendiente |
