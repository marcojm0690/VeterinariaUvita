# Marketplace Veterinaria Uvita: plan de trabajo

**Sprint:** 4, ampliado (fecha final propuesta: 10 de enero de 2027) · **Responsables:** [sprint-4-marketplace-asignaciones.md](sprint-4-marketplace-asignaciones.md)

## Objetivo

Un marketplace dentro de la aplicación donde vendedores externos, aprobados por la veterinaria, publican productos para mascotas y los clientes los piden.

## Alcance

| Rol | Qué puede hacer |
| --- | --- |
| Visitante | Ver el catálogo y el detalle de productos |
| Cliente | Comprar, consultar y cancelar pedidos, calificar |
| Vendedor | Publicar productos, controlar existencias, atender sus pedidos |
| Personal clínico | Usar los módulos clínicos actuales |
| Administrador | Aprobar y suspender vendedores, moderar publicaciones y categorías |

**Fuera de alcance en esta versión:** pago en línea (se paga al retirar o recibir, según se acuerde con el vendedor), comisiones y reportes de ventas, medicamentos que requieran receta, y logística de envíos.

**Por confirmar:**
- Que no haya pago en línea ni cobro de comisión.
- Quién es el administrador y quién aprueba vendedores.
- Las categorías iniciales.

## Historias y orden de trabajo

Cada historia tiene tres tareas: API, UI y pruebas funcionales.

| Ola | Historia | Prioridad | Depende de |
| --- | --- | --- | --- |
| 1 | US-401 (#279) Registrarse e iniciar sesión con roles | Must | Ninguna |
| 1 | US-402 (#280) Solicitar el registro como vendedor | Must | 401 |
| 1 | US-403 (#281) Aprobar y suspender vendedores | Must | 402 |
| 1 | US-404 (#282) Publicar y administrar productos | Must | 403 |
| 2 | US-405 (#283) Controlar el inventario | Must | 404 |
| 2 | US-406 (#284) Explorar el catálogo | Must | 404 |
| 2 | US-407 (#285) Usar un carrito de compras | Must | 405, 406 |
| 3 | US-408 (#286) Confirmar un pedido | Must | 407 |
| 3 | US-409 (#287) Gestionar los pedidos recibidos | Must | 408 |
| 3 | US-410 (#288) Consultar y cancelar mis pedidos | Should | 408 |
| 4 | US-411 (#289) Moderar publicaciones y categorías | Should | 404 |
| 4 | US-412 (#290) Calificar productos y vendedores | Could | 409 |

US-404 necesita categorías antes de que exista su administración (US-411): se cargan unas iniciales desde el inicio.

## Calendario propuesto

| Semana | Trabajo |
| --- | --- |
| 14 al 20 de diciembre | Contratos de API de US-401 a US-409; construir US-401 y US-402 |
| 21 al 27 de diciembre | US-403 y US-404 |
| 28 de diciembre al 3 de enero | US-405, US-406 y US-407 |
| 4 al 10 de enero | US-408 y US-409; US-410 a US-412 solo si queda tiempo |

Las dos semanas centrales tienen feriados. Si el avance se atrasa, se recorta en este orden: US-412, US-411, US-410.

## Enfoque técnico (propuesta)

- **Contratos primero:** acordar rutas, datos y errores de la API antes de programar, como en [contratos-api-sprint-4.md](contratos-api-sprint-4.md). Así UI y API avanzan en paralelo.
- **Cuentas:** ASP.NET Core Identity con tokens JWT. La clave de firma y la cuenta inicial de administrador se configuran en Azure, no en el repositorio.
- **Precios:** enteros en colones. SQLite no ordena ni compara bien los decimales.
- **Existencias:** pedido y descuento en una sola transacción, descontando solo si la cantidad alcanza, para que dos compras no se lleven la última unidad.
- **Pedidos:** cada línea guarda el nombre y el precio del momento de la compra.
- **Imágenes:** validar extensión y contenido como en los documentos del expediente, con límite de 2 MB y 4 por producto.

US-401 cambia el acceso a los módulos clínicos actuales: después de integrarla, sus pantallas y pruebas necesitan iniciar sesión. Conviene integrarla temprano y avisar al equipo.

## Riesgos

| Riesgo | Qué hacer |
| --- | --- |
| **Demasiado trabajo para el plazo.** Son 36 tareas nuevas y, según el tablero al 13 de diciembre, quedan 24 tareas anteriores del Sprint 4 sin terminar. El Sprint 3 no completó ninguna de sus historias. | Actualizar el tablero, decidir qué tareas clínicas van primero y comprometer solo las historias Must. |
| **Revisión concentrada en una persona.** Todo pull request requiere la aprobación del dueño del repositorio, y nadie puede aprobar el suyo. | Agregar otra persona en CODEOWNERS y revisar a diario. |
| **No hay inicio de sesión hoy.** | No usar datos reales hasta terminar US-401. |
| **Plan gratuito de Azure (F1):** 1 GB de almacenamiento y 60 minutos de CPU al día. Cien productos con 4 imágenes de 2 MB ya son 800 MB. | Reducir las imágenes, cargar pocos datos de prueba o subir de plan. |
| **La validación de los pull requests falla** porque Static Web Apps llegó al máximo de entornos de prueba. | Borrar entornos antiguos en el portal de Azure. |

## Definición de terminado

- Cumple los criterios de aceptación de la historia en Azure DevOps.
- La API y el frontend compilan y las pruebas pasan.
- Entró a `main` por pull request revisado.
- El tablero está actualizado.
