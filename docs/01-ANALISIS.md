# 01 · Análisis

> Fase 1. Se hace **antes** de escribir código. El cliente (integrante A) responde; el
> líder técnico (integrante B) convierte las respuestas en requisitos e historias.

---

## 1. Entrevista con la dueña (guion y respuestas)

Entrevista de 20 minutos, día 1. Se graba o se toma nota; se adjunta como evidencia.

| # | Pregunta | Respuesta de Aurora |
|---|---|---|
| 1 | ¿Cómo agendas hoy? | Por WhatsApp y en un cuaderno. A veces se me cruzan dos clientas. |
| 2 | ¿Qué servicios vendes más? | Corte, tinte, peinado, uñas y facial. El tinte es el que más tarda. |
| 3 | ¿Cuánto dura cada servicio? | Corte 30 min, peinado 45, uñas 60, facial 60, tinte 90. |
| 4 | ¿Qué horario tienes? | Lunes a sábado de 9 a 19. Domingo cerrado. Como de 2 a 3. |
| 5 | ¿Atiendes varias clientas a la vez? | No, una a la vez. Yo sola. |
| 6 | ¿Qué pasa si alguien no llega? | Pierdo el lugar. Quiero poder marcarla como «no asistió». |
| 7 | ¿Cobras anticipo? | No, todo en el local. |
| 8 | ¿Quieres que la clienta cree cuenta? | No, que sea rápido. Con su nombre y teléfono basta. |
| 9 | ¿Cómo confirmas? | Le mando WhatsApp. Si el sistema me lo dejara escrito, mejor. |
| 10 | ¿Qué necesitas ver al abrir? | Las citas de hoy, en orden, y cuánto voy a cobrar. |

### Dolor principal (frase del cliente)

> «Lo que más me duele es que se me encimen las citas. Pierdo clientas y quedo mal.»

Eso define la prioridad: **evitar traslapes** es la historia más importante del MVP.

---

## 2. Requisitos funcionales

| ID | Requisito | Prioridad |
|---|---|---|
| RF-01 | Mostrar el catálogo de servicios con duración y precio | Must |
| RF-02 | Calcular horarios disponibles para un servicio y un día | Must |
| RF-03 | Registrar una cita con nombre y teléfono | Must |
| RF-04 | Impedir traslapes entre citas y con bloqueos | Must |
| RF-05 | Impedir citas fuera del horario o en día cerrado | Must |
| RF-06 | Entregar un código para consultar y cancelar la cita | Must |
| RF-07 | Panel de la dueña con la agenda del día | Must |
| RF-08 | Cambiar estado de una cita (confirmada, atendida, cancelada, no asistió) | Must |
| RF-09 | Bloquear horarios (comida, descanso, día completo) | Should |
| RF-10 | Reporte del día: citas, atendidas, canceladas e ingreso estimado | Should |
| RF-11 | Enlace de WhatsApp con el mensaje de confirmación prellenado | Could |
| RF-12 | Consultar la cita por código desde el sitio | Could |

## 3. Requisitos no funcionales

| ID | Requisito |
|---|---|
| RNF-01 | Usable en celular desde 360 px |
| RNF-02 | Respuesta de la API < 300 ms en local |
| RNF-03 | Las reglas de negocio se validan en el servidor, no solo en la pantalla |
| RNF-04 | El panel de administración requiere token; no es público |
| RNF-05 | Contraste AA y navegación con teclado |
| RNF-06 | Datos de prueba cargados con un comando (`npm run seed`) |
| RNF-07 | Pruebas automáticas de las reglas de negocio con `npm test` |

---

## 4. Historias de usuario

Formato: *Como [quién], quiero [qué], para [para qué]* + criterios de aceptación.

### US-01 · Ver servicios (Must)
**Como** clienta, **quiero** ver los servicios con su duración y precio, **para** elegir
el que necesito.

- Dado que entro al sitio, cuando carga, veo al menos 5 servicios con nombre, duración y precio.
- Si un servicio está desactivado, no aparece.
- En celular se ve en una columna, sin scroll horizontal.

### US-02 · Ver horarios disponibles (Must)
**Como** clienta, **quiero** ver qué horas están libres, **para** no pedir una que ya está ocupada.

- Al elegir servicio y fecha, solo aparecen horas donde la cita **cabe completa** antes del cierre.
- No aparecen horas ocupadas por otra cita ni por un bloqueo.
- Los domingos y los días bloqueados aparecen como «Cerrado».
- No se ofrecen horas en el pasado ni con menos de 2 horas de anticipación.

### US-03 · Reservar (Must)
**Como** clienta, **quiero** reservar con mi nombre y teléfono, **para** quedarme con el lugar.

- Pido nombre (2–60 caracteres), teléfono (10 dígitos) y acepto el aviso de privacidad.
- Si el horario se ocupó mientras llenaba el formulario, recibo un aviso claro y se me
  ofrecen otras horas (no se guarda una cita encimada).
- Al terminar veo un código de 6 caracteres y los datos de mi cita.

### US-04 · Consultar y cancelar (Must)
**Como** clienta, **quiero** cancelar con mi código, **para** liberar el lugar si no puedo ir.

- Con el código veo servicio, fecha, hora y estado.
- Cancelar pide confirmación y deja la cita en «cancelada».
- Una cita cancelada libera su horario.
- Un código inexistente muestra «No encontramos esa cita», sin revelar datos de otras.

### US-05 · Agenda del día (Must)
**Como** dueña, **quiero** abrir y ver las citas de hoy en orden, **para** saber cómo va mi día.

- Veo hora, clienta, servicio, teléfono y estado.
- Veo el total de citas y el ingreso estimado del día.
- Puedo moverme al día anterior y al siguiente.

### US-06 · Cambiar estado (Must)
**Como** dueña, **quiero** marcar una cita como atendida, cancelada o no asistió.

- El cambio se guarda y se refleja en el reporte.
- Cancelar desde el panel libera el horario.
- No se puede marcar como atendida una cita cancelada.

### US-07 · Bloquear horarios (Should)
**Como** dueña, **quiero** bloquear mi hora de comida, **para** que no me agenden.

- Puedo bloquear un rango en una fecha (por ejemplo 14:00–15:00).
- Ese rango deja de ofrecerse y no permite reservas encimadas.
- Puedo eliminar el bloqueo.

### US-08 · Reporte del día (Should)
**Como** dueña, **quiero** un resumen del día, **para** saber cuánto trabajé y cuánto cobré.

- Muestra citas totales, atendidas, canceladas, no asistió e ingreso estimado.
- El ingreso suma solo citas atendidas.
- Coincide con lo que se ve en la agenda.

### US-09 · Confirmación por WhatsApp (Could)
**Como** dueña, **quiero** mandar la confirmación escrita, **para** no redactarla cada vez.

- Al crear la cita se genera un enlace `wa.me` con el mensaje armado.
- El mensaje incluye nombre, servicio, fecha, hora y código.

---

## 5. Alcance congelado

El día 2 se congela esta lista. Cualquier idea nueva entra como **solicitud de cambio**
(plantilla en `docs/plantillas/solicitud-cambio.md`) y el cliente decide: al sprint, al
backlog o se rechaza.

## 6. Definition of Ready

Una historia entra a desarrollo solo si:

- [ ] Tiene criterios de aceptación verificables.
- [ ] Tiene prioridad y estimación.
- [ ] El cliente la leyó y la aprobó.
- [ ] No depende de otra historia sin terminar (o la dependencia está anotada).
