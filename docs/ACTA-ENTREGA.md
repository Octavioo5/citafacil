# Acta de entrega y aceptación

**Proyecto:** CitaFácil — reservas para Salón Aurora
**Fecha:** 14 / 12 / 2026
**Lugar:** Culiacán, Sinaloa

## 1. Partes

| Rol | Nombre | Firma |
|---|---|---|
| Cliente / dueña del salón | | |
| Líder técnico (QA) | | |
| Desarrollador (agente de IA) | Hermes Agent | — |

## 2. Entregado

| Elemento | Estado | Dónde |
|---|---|---|
| Sitio público de reservas | Publicado | URL: `https://citafacil-ojkm.onrender.com` |
| Panel de administración | Funcionando | `https://citafacil-ojkm.onrender.com/#panel` — clave entregada en el gestor de contraseñas |
| Código fuente completo | Entregado | Repositorio: `https://github.com/Octavioo5/citafacil` |
| Manual de la dueña (1 página) | Entregado y explicado | `docs/MANUAL-DUENA.md` |
| Capacitación de 15 min | Realizada | Guion y registro en `docs/MANUAL-DUENA.md` |
| Base de datos inicial | Cargada | 5 servicios (Corte, Peinado, Uñas, Facial, Tinte) y horario 09:00–19:00, domingo cerrado |
| Pruebas automáticas | 72 casos | `npm test` — 1 o 2 se omiten según la hora (regla de las 2 horas) |
| Documentación de las 5 fases | Entregada | `docs/00` a `docs/05` |
| Evidencias del proceso | Entregadas | `evidencias/` |

## 3. Pruebas de aceptación

| Historia | Cómo se probó | Aceptada |
|---|---|---|
| US-01 Catálogo de servicios | Abrir el sitio y ver los 5 servicios con duración y precio | Sí |
| US-02 Disponibilidad | Elegir servicio y día; ver horas libres, domingo cerrado y bloqueos | Sí |
| US-03 Reservar | Crear una cita desde el celular y recibir el código de 6 caracteres | Sí |
| US-04 Consultar o cancelar | Buscar la cita por código y cancelarla | Sí* |
| US-05 Agenda del día | Ver la agenda con totales y teléfonos | Sí |
| US-06 Cambiar estado | Marcar atendida, no asistió y cancelada | Sí |
| US-07 Bloqueos | Bloquear 14:00–15:00 y comprobar que la hora desaparece | Sí |
| US-08 Reporte del día | Ver cifras, cobrado y desglose por servicio | Sí |

\* **US-04:** la consulta por código se probó en producción (cita XJ5WCY); la
cancelación se verificó en la sesión local del 14/12 y está cubierta por las pruebas
automáticas, no se repitió en producción para no borrar la cita de la demo.

## 4. Pendientes aceptados

| Pendiente | Motivo | Cuándo |
|---|---|---|
| Aviso por correo automático | Fuera del MVP (CF-19) | Si la dueña lo pide |
| Pagos en línea | El salón cobra en local | No planeado |
| Varias empleadas con su propia cuenta | Una sola persona atiende | Si el salón crece |
| Citas guardadas al reiniciarse el servicio | Plan gratuito con disco efímero: se pierden al redesplegar **y al despertar tras dormirse** (ADR-008) | Al pasar a un plan con disco persistente o a PostgreSQL |
| Aviso por WhatsApp automático | Hoy lo envía la clienta con un botón | No planeado |

## 5. Observaciones del cliente

_______________________________________________________________________________

_______________________________________________________________________________

## 6. Declaración

La clienta declara que el sistema **cubre lo acordado en el alcance del MVP**, que
recibió el manual y la capacitación, que creó y atendió una cita real, y que los
pendientes de la sección 4 quedan aceptados para una etapa posterior.

_________________________          _________________________
Cliente                             Líder técnico
