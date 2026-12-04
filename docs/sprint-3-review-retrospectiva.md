# Sprint 3: Review y Retrospectiva

**Proyecto:** Veterinaria Uvita · **Sprint:** 16 al 29 de noviembre de 2026

## Sprint Review

**Resultado:** no se completó ninguna de las 12 historias clínicas planificadas (US-301 a US-312). El trabajo se concentró en la interfaz y el despliegue, que no estaban en el backlog original.

| Ítem | Entregado | Estado |
| --- | --- | --- |
| TEC-301 (#258) | Mejoras de interfaz y del módulo de mascotas | Done |
| TEC-302 (#259) | Frontend publicado en Azure Static Web Apps con despliegue automático | Done |
| TEC-303 (#260) | API en Azure (plan gratuito) con despliegue automático y corrección del módulo Mascotas | Done (30/11, después del cierre) |

**Pendiente:** US-301 a US-312, incluidas las historias *Must* US-301 (evolución clínica), US-302 (signos vitales), US-303 (vacunas) y US-305 (tratamientos). La API ya tenía una base de expedientes médicos (diagnóstico, tratamiento y notas), pero ninguna pantalla la utiliza.

**Traslado:** las historias pendientes, con sus subhistorias y tareas, se movieron al [Sprint 4](sprint-4-asignaciones.md).

**Demo:** https://proud-bush-09651cb0f.3.azurestaticapps.net

**Limitación:** la API todavía no tiene inicio de sesión; solo se deben usar datos ficticios.

## Retrospectiva

**Qué salió bien**
- Mejoraron la interfaz y el módulo de mascotas.
- La aplicación quedó disponible en la nube sin costo de hosting previsto (planes gratuitos).
- El frontend y la API ahora se despliegan automáticamente desde GitHub.

**Qué mejorar**
- Lo trabajado no coincidió con lo planificado.
- El tablero no reflejaba el trabajo realizado.
- El código en `main` no compilaba por el módulo Mascotas y se corrigió hasta el despliegue.
- El despliegue de la API terminó después del cierre del sprint.
- La corrección final se subió directamente a `main`, sin cumplir la regla de usar pull request.

**Acciones para el Sprint 4**
1. Replanificar las historias pendientes y priorizar las *Must*.
2. Validar en cada pull request que la API y el frontend compilen.
3. Hacer todos los cambios mediante pull request.
4. Actualizar el tablero durante el sprint y registrar el trabajo técnico desde la planificación.
5. Agregar autenticación antes de usar datos reales.
