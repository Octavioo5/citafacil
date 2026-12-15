# 03 · Desarrollo

> Fase 3. El trabajo se organiza en **Linear** y lo ejecuta **Hermes** por tickets.
> Las personas no escriben el código: escriben el ticket, revisan y deciden.

---

## 1. Flujo de trabajo (el mismo todos los días)

```
Cliente pide  →  Líder escribe ticket  →  Hermes implementa  →  Líder revisa
   (Linear)         con criterios            en rama            contra DoD
                                                                     │
                    ┌────────────────────────────────────────────────┤
                    ▼                                                ▼
            Solicitud de cambio                                  Aprobado
            (vuelve a Hermes)                              → merge a main
```

**Reglas del flujo**

1. Un ticket a la vez. Nada de «hazme todo el sistema».
2. Hermes trabaja en `feature/CF-05-catalogo`; nunca en `main`.
3. Antes de pedir revisión, Hermes corre `npm test` y `npm run build` y pega el resultado.
4. El líder revisa el diff **y** prueba en el navegador.
5. Solo el líder mueve el ticket a «Done». Si no cumple, vuelve a «In progress» con un
   comentario que dice **qué falta y por qué**, no solo «está mal».

## 2. Sprints

### Sprint 1 — «Que se pueda reservar» (día 3)

| Ticket | Historia | Puntos |
|---|---|---|
| CF-05 | Catálogo de servicios | 2 |
| CF-06 | Disponibilidad por día | 3 |
| CF-07 | Reservar sin traslapes | 5 |
| CF-08 | Código + confirmación WhatsApp | 2 |

**Meta del sprint:** una persona ajena reserva una cita desde su celular sin ayuda.

### Sprint 2 — «Que la dueña la use» (día 4)

| Ticket | Historia | Puntos |
|---|---|---|
| CF-09 | Agenda del día | 3 |
| CF-10 | Cambiar estado / cancelar | 2 |
| CF-11 | Bloquear horarios | 3 |
| CF-12 | Reporte del día | 2 |

**Meta del sprint:** Aurora ve su día, cancela una cita y bloquea su comida.

## 3. Ramas y commits

```
main
├── feature/CF-05-catalogo
├── feature/CF-06-disponibilidad
└── fix/CF-14-traslape-90min
```

Commits: `feat(citas): impedir traslape en servidor` · `fix(agenda): mostrar citas canceladas`.

## 4. Prompts para Hermes

Los prompts completos están en `prompts/hermes.md`. Regla de oro: **cada prompt cita el
ticket y sus criterios**, y termina pidiendo evidencia (prueba, captura o salida de
comandos). Así la IA no «opina»: demuestra.

## 5. Cambios solicitados por el cliente (human in the loop)

| ID | Día | Quién pidió | Qué pidió | Decisión | Resultado |
|---|---|---|---|---|---|
| CR-01 | 3 | Aurora | «Los domingos no abro, que no se pueda agendar» | Entra al Sprint 1 (es regla, no adorno) | CF-06 ajustado y probado |
| CR-02 | 4 | Aurora | «Que el botón de WhatsApp ya lleve el mensaje escrito» | Entra al Sprint 2 | CF-08 ampliado |
| CR-03 | 4 | Aurora | «Que me avise por correo cuando alguien reserve» | **Rechazado del MVP**: depende de correo y no hay tiempo; al backlog | Anotado como CF-19 |
| CR-04 | 5 | Líder | «El reporte debe contar no asistió» | Aceptado como corrección | Bug B-02 corregido |

> Esta tabla es la prueba central de la asignatura: el cliente decide, la IA ejecuta y
> el equipo documenta el porqué.

## 6. Bitácora

| Día | Ticket | Prompt (resumen) | Qué entregó Hermes | Revisión | Resultado |
|---|---|---|---|---|---|
| 1 | — | «Crea el proyecto y las 19 issues desde `backlog/BACKLOG.md`» | Proyecto **CitaFácil** y 19 issues con prioridad, estimación, etiquetas y criterios | Verificado en Linear: `Scope 19`, `Completed 0` | Aceptado |
| 3 | CF-05 | «Implementa el catálogo según US-01…» | Router `GET /api/servicios` (solo `activo = 1`, `ORDER BY orden`), `Catalogo.tsx` mobile-first y montaje en `server/index.ts`. El cupo de IA se agotó a mitad del ticket, así que el equipo cerró `App.tsx` y la prueba de integración, y alineó el catálogo con el wireframe | `npm test` 2/2, `typecheck` y `build` limpios, API y portada 200 por HTTP con los 5 servicios y captura en `evidencias/e13-catalogo.png` | Revisado y aprobado por el líder; merge `4a8295e` a master |
| 3 | CF-06 | «Calcula disponibilidad según reglas 1–5…» | Endpoint `GET /api/disponibilidad` (domingo, día bloqueado, plazo de 30 días, rejilla de 30 min, 2 h de anticipación y traslapes), calculado en hora de Culiacán (`America/Mazatlan`), con 9 pruebas. En la revisión se pidieron 3 casos más (pasado, +31 días, servicio inactivo). Además se detectó y corrigió el bloqueo de SQLite entre archivos de prueba | 13/13 en tres corridas, `typecheck` y `build` limpios, reglas verificadas por HTTP (domingo, pasado, +31 días, 90 min, 404, 400); aprobado por el líder | Merge `9c8997d` |
| 3 | CF-07 | «Reserva con transacción y 409…» | `POST /api/citas` con validación (nombre 2–60, teléfono de 10 dígitos normalizado, aviso obligatorio, notas ≤ 200), traslapes por intervalo contra citas activas y bloqueos dentro de `BEGIN IMMEDIATE` con rechequeo, 409 `HORARIO_OCUPADO` con hasta 3 horas alternas, código único de 6 caracteres (5 reintentos) y `creada_en` en hora de Culiacán. `calcularHoras` se extrajo de la disponibilidad para no duplicar reglas. Pantalla `Reserva.tsx` en una sola vista (servicio → fecha ≤ 30 días → rejilla de horas → datos → confirmación con código y foco accesible), catálogo con **Elegir** y `api.ts`/`fecha.ts` tipados. 10 pruebas nuevas (23 en total) | 23/23, `typecheck` y `build` limpios; probado por HTTP (201, 409 con alternas, 400, 404, domingo) y en el navegador real (reserva `VNQSFT`, conflicto con alternas `13:30/14:00/14:30`, día lleno por anticipación de 2 h) | Aprobado por el líder, merge `e05fcdc` |
| 4 | CF-08 | «Código de cita y WhatsApp…» | `GET /api/citas/:codigo` (normaliza con `trim` + mayúsculas, 400 `CODIGO_INVALIDO`, 404 `CITA_NO_ENCONTRADA` sin listar nada) y `POST /api/citas/:codigo/cancelar` en `BEGIN IMMEDIATE` (pendiente/confirmada → cancelada; cancelada, atendida o no_asistio → 409 con su `estado`). Helper `buscarCita()` + `respuestaCita()` en lugar de repetir el `SELECT … JOIN`. Pantalla `ConsultaCita.tsx` (código en mayúsculas, tarjeta con servicio/fecha/hora/precio/estado, confirmación en línea sin `window.confirm`, aviso «el horario ya está libre»), `whatsapp.ts` con `wa.me` y botón en la confirmación de reserva | 30/30, `typecheck` y `build` limpios; verificado por HTTP (200, 404, 400, minúsculas, cancelar libera la hora, doble cancelación 409) y en el navegador real (buscar `QBHDM9`, cancelar y ver la hora volver a la disponibilidad, enlace `wa.me/526675773039`, errores 404 y 400 en pantalla) | Aprobado por el líder, merge `d6f4265` |
| 4 | CF-09 | «Panel del día según US-05…» | `GET /api/admin/citas` protegido con `X-Admin-Token` (401 `NO_AUTORIZADO`), fecha por defecto el día de hoy en Culiacán, 400 `FECHA_INVALIDA`, citas del día ordenadas por hora con clienta, teléfono, servicio y estado, y resumen con `ingreso_estimado` (pendientes + confirmadas + atendidas). Pantalla en `#panel` con clave guardada en `sessionStorage` (ADR-006), navegación día anterior/siguiente y por fecha, tabla con `tel:` y estado en color, «Salir» y estado vacío | 37/37, `typecheck` y `build` limpios; verificado por HTTP (401 sin clave y con clave mala, 3 citas ordenadas `09:00/10:00/11:30`, ingreso $750, fechas inválidas 400, sin fecha = hoy) y en el navegador (clave mala → «Esa clave no es correcta», agenda real, día siguiente vacío, sesión conservada al recargar, vuelta al sitio público sin recargar) | Aprobado por el líder, merge `79c1d22` |
| 4 | CF-10 | «Cambiar estado desde el panel…» | `PATCH /api/admin/citas/:id` con `requiereAdmin` (401 `NO_AUTORIZADO`), id no entero → 400 `ID_INVALIDO`, estado fuera de la lista → 400 `ESTADO_INVALIDO`, cita inexistente → 404 `CITA_NO_ENCONTRADA`; mismo estado → 200 idempotente; `cancelada` no se reabre (409 `TRANSICION_INVALIDA`); al volver desde `no_asistio` a un estado activo se recheca el traslape contra citas activas y bloqueos **excluyendo la propia cita** (409 `HORARIO_OCUPADO` con `horas_alternas`). `UPDATE` dentro de `BEGIN IMMEDIATE` y helper `respuestaCita` compartido con la agenda. En la tabla del panel, un `<select>` por fila con los cinco estados (`aria-label` por clienta), cancelación con confirmación en línea (nunca `window.confirm`) que libera el horario, select deshabilitado mientras guarda, error bajo la fila y el select de vuelta al estado anterior, recarga de la agenda y aviso «Estado actualizado» con `aria-live` | 46 pruebas (45 pasan, 1 omitida por la hora), `typecheck` y `build` limpios; verificado por HTTP (401, 400 de estado e id, 404) y en el navegador real (pendiente → atendida sube el resumen, cancelar pide confirmación sin tocar el servidor hasta aceptar, la hora 10:00 vuelve a la disponibilidad, cancelada → atendida 409 «Una cita cancelada no se puede reabrir», no_asistio → atendida con la hora tomada 409 «Esa hora ya está ocupada por otra cita», la tabla cabe sin scroll horizontal a 622 px) | Aprobado por el líder, merge `c79d3e5` |
| 4 | CF-11 | «Bloquear rangos (comida, descanso, día completo)…» | `POST /api/admin/bloqueos` (401 sin clave; 400 `FECHA_INVALIDA`, `FECHA_PASADA`, `HORA_INVALIDA` fuera de la rejilla de 30 min, `RANGO_INVALIDO`, `FUERA_DE_HORARIO`; 409 `BLOQUEO_TRASLAPADO` y `HORARIO_CON_CITAS` con las citas del día), de 09:00 a 19:00, con el día completo como 09:00–19:00 (`calcularHoras` ya lo devuelve cerrado con el motivo). `DELETE /api/admin/bloqueos/:id` responde 404 si no existe y la agenda incluye `bloqueos` con su motivo. En el panel, caja **Horarios bloqueados** con lista, botón **Quitar**, formulario Desde/Hasta/Motivo y casilla **Todo el día** que fija 09:00–19:00 y deshabilita las horas; avisos «Horario bloqueado» y «Bloqueo quitado» | 59 pruebas (58 pasan, 1 omitida por la hora), `typecheck` y `build` limpios; por HTTP: el bloqueo 14:00–15:00 quita 14:00 y 14:30 de la disponibilidad, 14:30–15:30 → 409 `BLOQUEO_TRASLAPADO`, 09:30–10:30 con cita a las 10:00 → 409 `HORARIO_CON_CITAS`, la agenda trae el bloqueo con «Comida»; en el navegador: alta y baja de dos bloqueos, errores bajo el formulario, «Todo el día» en 09:00–19:00 | Aprobado por el líder, merge `09f7431` |
| 4 | CF-12 | «Reporte del día…» | `GET /api/admin/reporte?fecha=` protegido (401 `NO_AUTORIZADO`), fecha por defecto el día de hoy, 400 `FECHA_INVALIDA`; totales por estado con el helper `contarCitas` **compartido con la agenda** para que las dos pantallas no puedan decir números distintos, `ingreso_cobrado` solo de las atendidas (ADR-007) y desglose `por_servicio` con citas, atendidas y cobrado. En el panel, caja **Reporte del día** con cuatro tarjetas, el cobrado, la línea que explica la diferencia con el «estimado» de arriba, cuántas quedan por atender y la tabla por servicio | 65 pruebas (64 pasan, 1 omitida por la hora), `typecheck` y `build` limpios; por HTTP: día vacío en ceros, día con 3 citas (`pendiente` de Corte, `atendida` de Uñas $350 y `cancelada` de Corte) → cobrado $350, estimado $600 y `por_servicio` Corte 2/$0, Uñas 1/$350; en el navegador: tarjetas 3/1/1/0, cobrado $350, «Por atender: 1 cita» y la tabla por servicio | Aprobado por el líder, merge `407609d` |
| 4 | CF-18 | «CR-01: no agendar en domingo» | La disponibilidad ya cerraba el domingo desde CF-06; se afinaron los códigos de `POST /api/citas` para que digan la causa: domingo → 400 `DIA_CERRADO` («El salón está cerrado los domingos»), fecha pasada o a más de 30 días → 400 `FECHA_INVALIDA`, servicio que se pasa del cierre → 400 `FUERA_DE_HORARIO`, menos de 2 h → 400 `MUY_PRONTO`. Pruebas: CP-09 (domingo), CP-11 (anticipación; se omite si el reloj no permite probarla) y regresión del traslape por intervalo. El contrato de códigos se documenta en `docs/02-DISENO.md` §5. De paso se corrigió que un JSON malformado respondía **500** y ahora responde 400 `DATOS_INVALIDOS`: el error es de quien llama, no del servidor | 68 pruebas (67 pasan, 1 omitida por la hora), `typecheck` y `build` limpios; por HTTP: domingo → `DIA_CERRADO`, ayer → `FECHA_INVALIDA`, 90 min a las 18:00 → `FUERA_DE_HORARIO`, 10:15 → `HORARIO_INVALIDO`, hoy a 30 min → `MUY_PRONTO`, reserva válida → 201 y JSON roto → 400 (antes 500) | Aprobado por el líder, merge `b5aa037` |
| 5 | CF-13 | «Plan y casos de prueba…» | Se revisó la cobertura de CP-01…CP-16 y se añadieron los que faltaban: **CP-05** (30 min dentro de una cita de 90) y **CP-12** (reservar a las 14:30 con un bloqueo de 14:00–15:00). Para que CP-11 no dependa del reloj, la regla de las 2 horas se movió a `cumpleAnticipacion()` y se prueba con valores fijos. Se llenó la tabla **caso ↔ prueba ↔ resultado** en `docs/04-PRUEBAS.md` §4 y se revisó la matriz: las 8 historias y los 20 CP aparecen. Se escribió `docs/CHECKLIST-MANUAL.md` con CP-17 a CP-20 para firmar en el teléfono real | 71 pruebas (70 pasan, 1 omitida por la hora), `typecheck` y `build` limpios; **16/16 CP automáticos en verde**. El checklist manual queda pendiente de la firma de la clienta, que se toma después de publicar (CF-15) | Aprobado por el líder, merge `8059734` |
| 5 | CF-14 | «Corrige B-01: traslape de 90 con 30…» | **Causas:** B-01 comparaba solo la hora de inicio (CF-07 ya lo corrigió comparando intervalos: `inicio < otra_fin && fin > otra_inicio`); B-02 venía de un reporte que solo sumaba pendientes/confirmadas/atendidas (CF-12 lo rehízo con el helper `contarCitas`, que incluye `no_asistio`); B-03 dejaba el botón al final del formulario, así que en un celular con el teclado abierto quedaba fuera de la pantalla. **Prevención:** pruebas de regresión B-01 (prueba 11 de `tests/citas.test.ts`) y B-02 (prueba 4 de `tests/admin-reporte.test.ts`); para B-03 el botón pasa a una barra `sticky bottom-0` en móvil (`sm:static` en escritorio) y queda como patrón para formularios largos | 68 pruebas (67 pasan, 1 omitida por la hora), `typecheck` y `build` limpios; B-03 verificado a 390 px con alto útil de 420 px (teclado abierto): antes el botón quedaba fuera de la pantalla y después se queda pegado al borde inferior. Capturas en `e15-bug-antes.jpg` y `e15-bug-despues.jpg` | Aprobado por el líder, merge `a221640` |
| 6 | CF-15 | «Publicar y cargar los datos reales…» | Publicación preparada en Render: `render.yaml` (Node 24, `npm ci && npm run build`, `npm start`, salud en `/api/salud`, `ADMIN_TOKEN` generada) y siembra automática al arrancar solo si la tabla `servicios` está vacía (`server/datos-iniciales.ts`; `npm run seed` pasa a ser un envoltorio). `docs/05-IMPLEMENTACION.md` §3 con Render paso a paso, verificación y túnel temporal como alternativa; ADR-008. Prueba de idempotencia: sembrar dos veces deja 5 servicios y el horario | 72 pruebas (71 pasan, 1 omitida por la hora), `typecheck` y `build` limpios; en local con `NODE_ENV=production`: `/api/salud` 200, 5 servicios, portada con el bundle de producción (sin `react-refresh`), ruta profunda 200, panel sin clave 401 y reserva 201 | Aprobado por el líder, merge `e78475c`. **Publicado el 14/12/2026 en `https://citafacil-ojkm.onrender.com`** (rama `master` en `github.com/Octavioo5/citafacil`): comprobado desde fuera `/api/salud` 200, 5 servicios, portada con el bundle de producción sin marcas de desarrollo, ruta profunda 200 HTML, panel y reporte sin clave 401, reserva vacía y JSON malformado 400 y `http://` → `301 https://`. Corregido antes del despliegue el `NODE_ENV` que habría roto el build (`5793d30`) y, ya publicado, el número de WhatsApp que faltaba en el bundle (`94a11db`) |
| 6 | CF-16 | «Manual, capacitación y acta» | `docs/MANUAL-DUENA.md`: una página con las etiquetas reales de la pantalla («← Día anterior», «Horarios bloqueados», «Cobrado»), tabla de estados con cuándo usar cada uno, bloqueo de comida o día completo, lectura del reporte, lo que ven las clientas, reglas que el sistema ya cuida, qué no hacer y qué hacer si algo falla. Al final, el **guion de capacitación de 15 min** con casillas que se marcan cuando la dueña hace cada bloque. `docs/ACTA-ENTREGA.md` con las 8 historias, los 5 pendientes aceptados (incluido el disco temporal del plan gratuito) y las firmas. `docs/05-IMPLEMENTACION.md` §6 a §8 dejan de duplicar el manual y apuntan a esos dos archivos | 72 pruebas (70 pasan, 2 omitidas por la hora), `typecheck` y `build` limpios. El manual y el acta se entregan listos; **la capacitación y la firma son presenciales** y quedan para el día 6, después de publicar | Aprobado por el líder, merge `33cc721` |
| 6 | CF-17 | «Demo y presentación» | Guion reescrito en `docs/GUION-DEMO.md` con **9 bloques cronometrados** de 0:00 a 9:40, quién habla en cada uno, qué se muestra y qué evidencia lo respalda. Se corrigen los datos que el guion viejo tenía mal: 19 tickets (no 18), 9 historias con 6 obligatorias, **72 pruebas** (decía 16) y los 3 bugs reales con su prueba de regresión. Se añade el **ensayo técnico**: `scripts/ensayo-demo.ts` recorre los 11 pasos del bloque «producto en vivo» contra la API real, mide cada uno y borra lo que crea (se puede repetir). Carpeta `evidencias/demo/` con las capturas del producto en orden, la salida real de `npm test`, el ensayo y el `git log`, más el inventario de lo que falta (capturas de Linear y de Hermes) | 72 pruebas (70 pasan, 2 omitidas por la hora), `typecheck` y `build` limpios; ensayo técnico **11/11 correctos en 137 ms** (reserva 201, traslape 409 con 3 alternas, panel sin clave 401, bloqueo que retira las 14:30, reporte con 1 atendida y $250 cobrado) y la base queda sin restos | Aprobado por el líder, merge `c43f5bd` |

## 7. Registro de incidentes

| Fecha | Qué pasó | Cómo se resolvió | Aprendizaje |
|---|---|---|---|
| 2026-12-11 | El modelo `gemini-2.5-flash` que eligió el asistente ya no existe para cuentas nuevas (`HTTP 404 NOT_FOUND`) | Se cambió a `gemini-3.5-flash` con `hermes config set model` y se probó con `hermes -z` | No confiar en el modelo por defecto del instalador: probarlo antes de trabajar |
| 2026-12-11 | Linear aparecía `not connected` aunque la app ya estaba autorizada en el navegador | Se repitió `hermes connectors connect linear` y se completó el flujo hasta la confirmación en la terminal | El OAuth termina cuando la terminal lo confirma, no cuando el navegador dice «listo» |
| 2026-12-11 | A media tarde Google empezó a devolver `429 Too Many Requests` en `gemini-3.5-flash` y Hermes dejó de trabajar en pleno ticket | Se cambió a `gemini-3.8-flash`, que tenía cupo | El cupo gratuito de Google es **por modelo**, no por cuenta |
| 2026-12-11 | Con `gemini-3.8-flash` el ticket CF-05 se quedó «pensando» 10 minutos y murió: `limit: 20 requests per day on Free Tier` | Se midió el límite real y se concluyó que 20 peticiones/día no sostienen un agente. Se añadió `agent.api_max_retries = 1` para que un 429 falle al instante en vez de tras 20 minutos y `scripts/elegir-modelo.ps1` para rotar modelos | Antes de elegir un modelo gratuito hay que leer su límite **por día**, no solo su calidad |
| 2026-12-12 | Se conectó Groq (1,000 peticiones/día) y Hermes respondió `413 Request too large ... (TPM): Limit 8000` incluso con un «hola» | Se midió: el prompt de sistema + herramientas de Hermes pesa ~11,400 tokens, más que el TPM del plan gratuito. Se descartó Groq y se dejó el script con aviso y `-Forzar` | El límite de **tokens por minuto** importa tanto como el de peticiones: si el prompt base no cabe, el proveedor es inservible |
| 2026-12-12 | A mitad de CF-05 apareció `429 ... retry in 7s`: era el límite de **5 peticiones por minuto**, no el diario | Se esperó al siguiente minuto y se reanudó con un prompt que prohíbe releer archivos; aun así el cupo se agotó, así que el equipo terminó los dos archivos que faltaban (`App.tsx` y la prueba) para no perder el avance | Un prompt que obliga a **escribir** (rutas y contenido definidos) gasta mucho menos cupo que uno que deja «explorar» |
| 2026-12-14 | `gemini-3.8-flash` agotó sus 20 peticiones y el alias `gemini-flash-latest` seguía fallando: se resuelve al mismo modelo agotado | Se cambió a nombres concretos (`gemini-3.5-flash`, luego `gemini-3.5-flash-lite`) y se documentó en `CONFIGURACION.md` | Con cupo **por modelo**, los alias `-latest` no sirven para rotar: hay que pedir el modelo exacto |
| 2026-12-14 | `npm test` falló con `database is locked` al añadir el segundo archivo de pruebas | Node ejecuta los archivos en paralelo y ambos escriben en la misma base SQLite. Se agregó `--test-concurrency=1` al script `test` | Dos suites sobre un solo archivo SQLite no pueden correr a la vez |
| 2026-12-14 | CF-07: Hermes se cortó **cuatro veces** con `429 ... 250000 input tokens per minute` a mitad del ticket; alcanzó a escribir el refactor y archivos incompletos | Se abrió sesión nueva, se cambió a `gemini-3.1-flash-lite` y aun así el turno (~70k de contexto × 6 llamadas) rebasaba el tope. El equipo terminó `server/citas.ts` y las 10 pruebas sobre el código parcial, revisando lo escrito | Con un tope **por minuto**, el contexto acumulado pesa tanto como el largo del prompt: en tickets grandes conviene `/new` antes de empezar y exigir el archivo completo en una sola respuesta |
| 2026-12-14 | CF-08: Hermes insertó las rutas nuevas pero **borró la línea `citasRouter.post('/citas', (req, res) => {`**, así que el ticket de reserva dejó de compilar y `npm test` ni arrancaba | Se comparó con el commit anterior, se restauró la línea y se limpiaron tres `as any` con una interfaz `CitaDetalleRow` | Un archivo que crece por parches necesita prueba de compilación después de **cada** cambio: el error estaba dos funciones antes del código nuevo |
| 2026-12-14 | El build de producción pasó de 230 kB a 451 kB: el `.env` traía `NODE_ENV=development` y Vite compilaba **React de desarrollo** | Se quitó `NODE_ENV` del `.env` (Vite ya usa `production` al compilar) y se dejó la advertencia en `.env.example`. Volvió a 236 kB | Una variable de entorno copiada sin pensar cambia el **producto**, no solo el servidor |
| 2026-12-14 | Al pegar en Hermes las instrucciones dirigidas al equipo (no el prompt del ticket) el agente intentó escribir un `.env` con un número de WhatsApp **inventado** | Se detuvo la aprobación con `Esc`, se creó el `.env` desde `.env.example` fuera del agente y la clienta confirmó su número real | Al agente se le pega **el prompt**, no la explicación para personas: no distingue a quién van dirigidas |
| 2026-12-14 | CF-09: Hermes metió `import { adminRouter }` **a la mitad de `server/index.ts`** y con ello desapareció `app.use('/api', citasRouter)`; todo `/api/citas` empezó a responder 404 `NO_ENCONTRADO` y cayeron 18 pruebas | Se leyó `index.ts` completo, se subió el import a la cabecera y se restauró el router de citas | Es el **mismo error que en CF-08**: parchear insertando borra líneas vecinas. Un error así no lo ve `typecheck`, solo las pruebas: hay que correrlas después de **cada** parche |
| 2026-12-14 | En CF-10 y CF-11 Hermes ya no completó ni un turno (`429 ... 250000 input tokens per minute`; la sesión TUI llevaba 89.7k de contexto) | El equipo escribió la pantalla de CF-09, y CF-10 y CF-11 completos (servidor, pruebas y pantalla), guiándose por los prompts de `prompts/hermes.md` como especificación | Cuando el agente deja de completar turnos, el prompt sigue sirviendo de **especificación**: el trabajo no se detiene, pero el registro debe decir quién escribió cada cosa |
| 2026-12-14 | Al preparar el despliegue se vio que `render.yaml` definía `NODE_ENV=production` y `npm start` usaba `tsx` (dependencia de desarrollo): `npm ci` podía no instalar `tsc`, `vite` ni `tsx` y romper el build o el arranque en Render | Se quita `NODE_ENV` del plano (la app no lo lee), el build usa `npm ci --include=dev` y `tsx` pasa a `dependencies`; `package-lock.json` se actualiza | Probar el **entorno de producción**, no solo el build local: una dependencia que solo se usa en `npm start` es de producción aunque se haya instalado como de desarrollo |
| 2026-12-14 | El repo no tenía remoto: todo vivía en la computadora y Render no tenía de dónde desplegar | Se creó `https://github.com/Octavioo5/citafacil`, se agregó `origin` y se subieron `master` y las 14 ramas de tickets | Un repo sin remoto no es un entregable: no hay respaldo ni despliegue. Configurarlo desde el inicio (regla 6) |
| 2026-12-14 | Primer despliegue en Render (`https://citafacil-ojkm.onrender.com`): todo respondía, pero **el botón de WhatsApp no aparecía** porque `VITE_WHATSAPP_SALON` estaba solo en el `.env` local y el bundle publicado no traía el número | Se agrega `VITE_WHATSAPP_SALON: "526675773039"` a `render.yaml`. Es un dato público que Vite incrusta en el bundle, no un secreto | Lo que Vite incrusta en el build hay que declararlo en el plano de despliegue, no confiar en el `.env` local |
| 2026-12-14 | La cita real `XJ5WCY` (19/12 14:00) **desapareció** de producción: al subir las evidencias (`7bf6571`) Render redesplegó y reinició la base SQLite, que en el plan gratuito vive en disco efímero | Se documenta en `docs/05-IMPLEMENTACION.md` §3.1 y se decide no volver a subir cambios hasta terminar las pruebas del panel; para la demo, crear los datos después del último despliegue | El disco efímero no es teoría: cualquier `push` borra las citas. En un sistema real, esto es la primera cosa a resolver (disco persistente o PostgreSQL) |
| 2026-12-14 | Durante las pruebas del panel se borró la base **sin subir nada**: la cita del 19/12, el bloqueo del 21/12 y la cita del 22/12 (creadas minutos antes) desaparecieron. Comprobado con la API: las horas volvieron a estar libres | Se entiende que el plan gratuito de Render **también reinicia el disco al despertar tras dormirse**, no solo al redesplegar. Se actualiza `docs/05-IMPLEMENTACION.md`, `docs/GUION-DEMO.md` y el aviso de la demo: los datos se crean durante la presentación | Un requisito de «los datos deben durar» no se cumple con disco efímero. Es deuda técnica aceptada y documentada (ADR-008), no un fallo del código |

## 8. Métricas del sprint

- Tickets planeados vs. terminados.
- Puntos comprometidos vs. completados.
- Bug encontrados en revisión (bueno: significa que la revisión sirve).
- Veces que hubo que repetir un prompt (mide qué tan claro fue el ticket).
