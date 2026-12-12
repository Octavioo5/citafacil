# Backlog — CitaFácil

Fuente de verdad de las tareas. Se importa a Linear (o se pide a Hermes que lo cree).
Estimación en puntos (1 = media hora, 5 = un día).

| ID | Fase | Título | Prioridad | Est. |
|---|---|---|---|---|
| CF-01 | Análisis | Entrevista y requisitos | Urgente | 1 |
| CF-02 | Análisis | Congelar alcance del MVP | Alta | 1 |
| CF-03 | Diseño | Modelo de datos y contrato de API | Alta | 2 |
| CF-04 | Diseño | Wireframes y sistema visual | Media | 2 |
| CF-05 | Desarrollo | Catálogo de servicios | Alta | 2 |
| CF-06 | Desarrollo | Disponibilidad por día | Urgente | 3 |
| CF-07 | Desarrollo | Reservar sin traslapes | Urgente | 5 |
| CF-08 | Desarrollo | Código de cita y WhatsApp | Media | 2 |
| CF-09 | Desarrollo | Agenda del día (panel) | Alta | 3 |
| CF-10 | Desarrollo | Cambiar estado y cancelar | Alta | 2 |
| CF-11 | Desarrollo | Bloquear horarios | Media | 3 |
| CF-12 | Desarrollo | Reporte del día | Media | 2 |
| CF-13 | Pruebas | Plan y casos de prueba | Alta | 2 |
| CF-14 | Pruebas | Corrección de bugs (B-01…B-03) | Urgente | 3 |
| CF-15 | Implementación | Despliegue y datos iniciales | Alta | 3 |
| CF-16 | Implementación | Manual, capacitación y acta | Media | 2 |
| CF-17 | Implementación | Demo y presentación | Alta | 2 |
| CF-18 | Cambio | CR-01: domingos cerrados | Alta | 1 |
| CF-19 | Backlog | CR-03: aviso por correo (no se hace) | Baja | 3 |

---

## CF-01 · Entrevista y requisitos
**Fase:** Análisis · **Prioridad:** Urgente · **Est.:** 1

Realizar la entrevista con la dueña y documentar respuestas, dolores y prioridades.

**Criterios de aceptación**
- Notas con fecha, hora y las 10 preguntas.
- Se identifican al menos 8 requisitos funcionales.
- Se documenta el dolor principal en palabras del cliente.
- Archivo: `docs/01-ANALISIS.md`.

## CF-02 · Congelar alcance del MVP
**Fase:** Análisis · **Prioridad:** Alta · **Est.:** 1

Definir qué entra y qué no, y aprobarlo con el cliente.

**Criterios de aceptación**
- Lista «dentro» y «fuera» del MVP.
- Cada historia tiene prioridad y criterios verificables.
- El cliente firma la aprobación (comentario en Linear o captura).

## CF-03 · Modelo de datos y contrato de API
**Fase:** Diseño · **Prioridad:** Alta · **Est.:** 2

Definir tablas, reglas de negocio y endpoints antes de codificar.

**Criterios de aceptación**
- Tablas `servicios`, `citas`, `bloqueos`, `ajustes` con tipos.
- 8 reglas de negocio numeradas.
- Tabla de endpoints con método, ruta, público y respuesta de error.
- Decisiones registradas como ADR.

## CF-04 · Wireframes y sistema visual
**Fase:** Diseño · **Prioridad:** Media · **Est.:** 2

Bocetos de las 4 pantallas principales y tokens de color y tipografía.

**Criterios de aceptación**
- Inicio, reserva, confirmación y panel.
- Versión móvil (360 px).
- Tokens con contraste AA.

## CF-05 · Catálogo de servicios
**Fase:** Desarrollo · **Prioridad:** Alta · **Est.:** 2

Mostrar los servicios activos con duración y precio.

**Criterios de aceptación**
- `GET /api/servicios` devuelve solo activos, ordenados.
- La portada muestra 5 servicios con nombre, duración y precio.
- En 360 px se ve en una columna.
- Un servicio desactivado no aparece.

## CF-06 · Disponibilidad por día
**Fase:** Desarrollo · **Prioridad:** Urgente · **Est.:** 3

Calcular las horas libres para un servicio y una fecha.

**Criterios de aceptación**
- Rejilla de 30 min, Lun–Sáb 09:00–19:00.
- La cita debe caber completa antes del cierre.
- Se excluyen citas activas y bloqueos.
- Domingo y días bloqueados: «Cerrado».
- No se ofrece pasado ni menos de 2 h de anticipación.

## CF-07 · Reservar sin traslapes
**Fase:** Desarrollo · **Prioridad:** Urgente · **Est.:** 5

Registrar la cita validando en el servidor.

**Criterios de aceptación**
- Valida nombre (2–60), teléfono (10 dígitos) y aviso de privacidad.
- Rechaza traslapes por intervalos (inicio/fin), no por hora exacta.
- Si se ocupó, responde 409 `HORARIO_OCUPADO` y horas alternas.
- Genera código único de 6 caracteres.
- La comprobación y el insert van en una transacción.

## CF-08 · Código de cita y WhatsApp
**Fase:** Desarrollo · **Prioridad:** Media · **Est.:** 2

Permitir consultar/cancelar con código y preparar el mensaje de confirmación.

**Criterios de aceptación**
- `GET /api/citas/:codigo` muestra servicio, fecha, hora y estado.
- Cancelar pide confirmación y libera el horario.
- Código inexistente: 404 sin datos de otras citas.
- Enlace `wa.me` con nombre, servicio, fecha, hora y código.

## CF-09 · Agenda del día (panel)
**Fase:** Desarrollo · **Prioridad:** Alta · **Est.:** 3

Panel de la dueña con las citas del día.

**Criterios de aceptación**
- Requiere `X-Admin-Token`; sin token, 401.
- Citas en orden de hora con clienta, servicio, teléfono y estado.
- Muestra total de citas e ingreso estimado.
- Navegación día anterior / siguiente.

## CF-10 · Cambiar estado y cancelar
**Fase:** Desarrollo · **Prioridad:** Alta · **Est.:** 2

Actualizar el estado de una cita desde el panel.

**Criterios de aceptación**
- Estados: pendiente, confirmada, atendida, cancelada, no asistió.
- Cancelar libera el horario.
- No se puede pasar de cancelada a atendida.

## CF-11 · Bloquear horarios
**Fase:** Desarrollo · **Prioridad:** Media · **Est.:** 3

Bloquear rangos (comida, descanso, día completo).

**Criterios de aceptación**
- Crear y borrar bloqueo por fecha y rango.
- El rango no se ofrece y bloquea reservas encimadas.
- Se ve en el panel con su motivo.

## CF-12 · Reporte del día
**Fase:** Desarrollo · **Prioridad:** Media · **Est.:** 2

Resumen diario para la dueña.

**Criterios de aceptación**
- Totales: citas, atendidas, canceladas, no asistió.
- Ingreso estimado suma solo atendidas.
- Coincide con la agenda del mismo día.

## CF-13 · Plan y casos de prueba
**Fase:** Pruebas · **Prioridad:** Alta · **Est.:** 2

Documentar y automatizar los casos CP-01 a CP-16.

**Criterios de aceptación**
- 16 casos automáticos en verde.
- Matriz historia → caso completa.
- 4 casos manuales con checklist firmado.

## CF-14 · Corrección de bugs
**Fase:** Pruebas · **Prioridad:** Urgente · **Est.:** 3

Corregir B-01, B-02 y B-03 con prueba de regresión.

**Criterios de aceptación**
- Cada bug tiene prueba que falla antes y pasa después.
- CP-07 sigue en verde (no bloquear de más).
- El ticket documenta causa y prevención.

## CF-15 · Despliegue y datos iniciales
**Fase:** Implementación · **Prioridad:** Alta · **Est.:** 3

Publicar y cargar los datos reales.

**Criterios de aceptación**
- URL con HTTPS funcionando.
- `npm run build` y `npm start` en producción.
- 5 servicios y horario cargados.
- Panel protegido y probado.

## CF-16 · Manual, capacitación y acta
**Fase:** Implementación · **Prioridad:** Media · **Est.:** 2

Entregar el manual y capacitar a la dueña.

**Criterios de aceptación**
- Manual de una página en lenguaje sencillo.
- Capacitación de 15 min realizada.
- Acta firmada por cliente y líder.

## CF-17 · Demo y presentación
**Fase:** Implementación · **Prioridad:** Alta · **Est.:** 2

Preparar y ensayar la demo de 8–10 min.

**Criterios de aceptación**
- Guion cronometrado y ensayado una vez.
- Capturas de respaldo por si falla internet.
- Se muestran las 5 fases y el cambio rechazado.

## CF-18 · CR-01: domingos cerrados
**Fase:** Cambio · **Prioridad:** Alta · **Est.:** 1

El cliente pide que no se pueda agendar en domingo.

**Criterios de aceptación**
- `GET /api/disponibilidad` responde «Cerrado» en domingo.
- `POST /api/citas` rechaza con `DIA_CERRADO`.
- Prueba CP-09 en verde.

## CF-19 · CR-03: aviso por correo (no se hace)
**Fase:** Backlog · **Prioridad:** Baja · **Est.:** 3

El cliente pidió aviso por correo al reservar. **Rechazado del MVP** por tiempo y
dependencia externa; queda documentado para una etapa posterior.

**Criterios de aceptación**
- Documentado en la tabla de cambios con el motivo del rechazo.
- No se implementa en este proyecto.
