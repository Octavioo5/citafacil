# Prompts para Hermes

> Copiar y pegar. La regla: **cada prompt cita el ticket y sus criterios**, pide una sola
> cosa y exige evidencia. Si el prompt es vago, la IA inventa; si es preciso, obedece.

---

## 0 · Preparación (una sola vez)

Abrir una terminal **en la carpeta del proyecto**:

```powershell
cd C:\Users\Octav\Documents\reservas-citas
hermes --tui
```

Dentro de Hermes:

```
Conecta Linear. Cuando lo tengas, muéstrame la lista de herramientas de Linear
disponibles y confirma con qué cuenta estoy trabajando.
```

> Si pide autorización, se abre el navegador y se acepta. Esa pantalla es la evidencia E-02.

---

## 1 · Crear el tablero (día 1)

```
Lee el archivo backlog/BACKLOG.md de este proyecto.

1. Crea en Linear el proyecto "CitaFácil" con la descripción del archivo.
2. Crea una issue por cada tarea CF-01 a CF-19, con su título, descripción y
   criterios de aceptación tal como están escritos.
3. Asigna prioridad y estimación según la tabla.
4. Pon las etiquetas: analisis, diseno, desarrollo, pruebas, implementacion, cambio.
5. No inventes tareas nuevas ni cambies el texto de los criterios.

Al terminar, dime cuántas issues creaste y el enlace al proyecto.
```

**Revisión humana:** abrir Linear y comprobar que son 19 y que los criterios están completos.

---

## 2 · Implementar un ticket (el prompt que más se usa)

```
Trabaja el ticket CF-07 de Linear ("Reservar sin traslapes").

Contexto:
- Lee docs/01-ANALISIS.md (US-03) y docs/02-DISENO.md (reglas 1–8 y contrato de API).
- El stack ya está decidido: React + Vite + TypeScript, Express + node:sqlite, zod.
- No cambies la arquitectura ni agregues dependencias sin pedirme permiso.

Alcance:
- Implementa ÚNICAMENTE lo que pide el ticket y sus criterios de aceptación.
- La validación de traslapes va en el servidor, dentro de una transacción.
- Si el horario se ocupó, responde 409 con el código HORARIO_OCUPADO y horas alternas.

Antes de terminar:
1. Crea la rama feature/CF-07-reserva.
2. Escribe pruebas para CP-01 a CP-07 y CP-14.
3. Corre `npm test` y `npm run build`; pega la salida completa.
4. Escribe un comentario en el ticket de Linear con: qué hiciste, qué probaste,
   qué archivos tocaste y qué dudas quedan.
5. NO hagas merge a main. Espera mi revisión.

Si algo del ticket es ambiguo, pregúntame antes de decidir.
```

---

## 2.1 · CF-06 con cupo escaso: «escribe, no explores»

> Con 20 peticiones por modelo y día, el agente no puede gastar 25 leyendo archivos.
> Este prompt le da las rutas, las reglas y las pruebas: solo tiene que escribir.

```
Trabaja el ticket CF-06 de Linear ("Disponibilidad por día").
Ya estás en la rama feature/CF-06-disponibilidad. No la cambies ni hagas merge.

Prohibido explorar: no leas docs, no abras archivos para "entender el proyecto",
no busques en el historial. Todo lo que necesitas está en este mensaje.
Escribe el código ya.

Archivo 1 — server/disponibilidad.ts

Router de Express llamado `disponibilidadRouter` con:
GET /disponibilidad?fecha=YYYY-MM-DD&servicio_id=N

Validación (usa zod, ya está instalado):
- fecha con formato YYYY-MM-DD y fecha real; servicio_id entero positivo.
- Si no valida: 400 { error: 'Fecha o servicio inválido', codigo: 'DATOS_INVALIDOS' }.
- Servicio inexistente o con activo = 0: 404
  { error: 'Servicio no encontrado', codigo: 'SERVICIO_NO_ENCONTRADO' }.

Respuesta 200:
{ fecha, servicio_id, duracion_min, cerrado, motivo, horas: ['09:00', ...] }
- motivo va null cuando cerrado es false.
- horas siempre ordenadas de menor a mayor.

Reglas (rejilla de 30 min, lunes a sábado 09:00–19:00):
1. Domingo: cerrado = true, motivo = 'Domingo cerrado', horas = [].
2. Día bloqueado: si hay un bloqueo de esa fecha que cubra todo el horario
   (hora_inicio <= '09:00' y hora_fin >= '19:00'), cerrado = true,
   motivo = el motivo del bloqueo o 'Día bloqueado', horas = [].
3. Fecha pasada o a más de 30 días de hoy: cerrado = true,
   motivo = 'Fuera del plazo de reserva', horas = []. (Hoy sí se permite.)
4. Horas candidatas: 09:00, 09:30 … 18:30; solo si hora + duracion_min <= 19:00.
5. Si la fecha es hoy, descarta las horas anteriores a ahora + 2 horas.
6. Descarta candidatas que se traslapen con citas activas de esa fecha
   (estado pendiente, confirmada o atendida) o con cualquier bloqueo de esa fecha.
   Dos intervalos [inicio, fin) se traslapan si inicio < fin_otro && fin > inicio_otro;
   que una cita termine justo a la hora de inicio de otra NO es traslape.
7. cancelada y no_asistio NO ocupan horario.

Usa la base con `import { db } from './db.ts'` (tablas servicios, citas, bloqueos).
Trabaja con fechas y horas locales, sin dependencias nuevas y sin console.log.

Archivo 2 — server/index.ts

Solo agrega el import y el montaje; no cambies nada más:
  import { disponibilidadRouter } from './disponibilidad.ts'
  app.use('/api', disponibilidadRouter)
(colócalo justo después de app.use('/api', serviciosRouter)).

Archivo 3 — tests/disponibilidad.test.ts

Copia el patrón de tests/servicios.test.ts (NODE_ENV='test' y await import).
Pruebas:
a) Un domingo dentro de los próximos 30 días → cerrado true y horas vacías.
b) Un día hábil libre, servicio de 30 min → incluye '09:00' y '18:30'.
c) Un día hábil libre, servicio de 90 min → incluye '09:00' y '17:30',
   y NO incluye '18:00'.
d) Cita activa 10:00–10:30 (servicio 30 min) → NO incluye '10:00';
   sí incluye '09:30' y '10:30'.
e) Esa misma cita en estado cancelada → sí incluye '10:00'.
f) Bloqueo 12:00–13:00 (servicio 30 min) → NO incluye '12:00' ni '12:30';
   sí incluye '13:00'.
g) Bloqueo de día completo 09:00–19:00 → cerrado true.
h) Hoy: todas las horas devueltas son >= ahora + 2 horas (si hoy es domingo
   o ya pasan las 17:00, marca la prueba como skip).
i) Servicio inexistente → 404. Fecha con formato incorrecto → 400.

Para que no dependan del día en que se ejecutan, calcula las fechas dentro de la
prueba con un helper de fecha local y usa una fecha distinta por caso (offsets +1…+8).
Antes y después de cada prueba borra solo las citas y bloqueos de esa fecha
(es la base de desarrollo). No borres servicios ni la base completa.

Al terminar:
1. Corre `npm.cmd test` y `npm.cmd run build`; pega la salida.
2. Comenta en Linear CF-06: qué hiciste, qué probaste, archivos tocados y dudas.
3. NO hagas merge a main.
```

---

## 2.2 · CF-07 parte A: reservar en el servidor

> Ticket grande (5 puntos). Se parte en dos: primero la API con sus pruebas, luego la
> pantalla. Así el cupo alcanza y la revisión es más fácil.

```
Trabaja el ticket CF-07 de Linear ("Reservar sin traslapes"), SOLO el servidor.
Ya estás en la rama feature/CF-07-reserva. No la cambies ni hagas merge.

Prohibido explorar: no leas docs ni abras archivos de más. Todo está aquí.

Archivo 1 — server/disponibilidad.ts (refactor mínimo)

Extrae el cálculo del handler a una función exportada, sin cambiar el comportamiento:
  export function calcularHoras(
    servicio: { id: number; duracion_min: number },
    fecha: string,
  ): { cerrado: boolean; motivo: string | null; horas: string[] }
El GET /disponibilidad debe usarla. La respuesta JSON no cambia.

Archivo 2 — server/citas.ts

Router `citasRouter` con POST /citas.

Cuerpo JSON esperado:
{ servicio_id, fecha, hora, cliente_nombre, cliente_telefono, notas?, acepta_aviso }
- servicio_id entero positivo y servicio existente con activo = 1; si no:
  404 { error: 'Servicio no encontrado', codigo: 'SERVICIO_NO_ENCONTRADO' }.
- fecha YYYY-MM-DD real; hora HH:MM en la rejilla (múltiplo de 30 entre 09:00 y 18:30).
- cliente_nombre: trim, entre 2 y 60 caracteres.
- cliente_telefono: exactamente 10 dígitos (quita espacios y guiones antes de validar).
- acepta_aviso debe ser true.
- notas opcional, máximo 200 caracteres.
- Cualquier fallo de esos: 400 { error: '<mensaje claro en español>', codigo: 'DATOS_INVALIDOS' }.

Reglas de horario:
- Si el día está cerrado, es pasado o está fuera de los 30 días, o la hora no está en la
  rejilla o no cabe antes de las 19:00:
  400 { error: 'Ese horario no está disponible', codigo: 'HORARIO_INVALIDO' }.
- Calcula las horas con calcularHoras. Si la hora pedida no está entre ellas (cita o
  bloqueo), responde:
  409 { error: 'Ese horario ya no está disponible', codigo: 'HORARIO_OCUPADO',
        horas_alternas: [hasta 3 horas, las más cercanas posteriores a la pedida;
        si no hay posteriores, las primeras libres] }.

Transacción (obligatoria):
- BEGIN IMMEDIATE; vuelve a comprobar traslape por intervalo [inicio, fin) contra citas
  activas (pendiente, confirmada, atendida) y contra bloqueos de esa fecha.
- Si se ocupó: ROLLBACK y 409 como arriba.
- Si no: INSERT y COMMIT.

Código de la cita:
- 6 caracteres del alfabeto 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789' (sin 0, O, 1, I).
- Único: si choca, reintenta hasta 5 veces; si no lo logra, 500.
- creada_en con fecha local de Culiacán en formato 'YYYY-MM-DD HH:MM:SS'
  (Intl.DateTimeFormat('sv-SE', { timeZone: 'America/Mazatlan', ... })).

Respuesta 201:
{ codigo, fecha, hora, duracion_min, estado: 'pendiente',
  servicio: { id, nombre, precio } }

Archivo 3 — server/index.ts

Solo agrega el import y el montaje después del router de disponibilidad:
  import { citasRouter } from './citas.ts'
  app.use('/api', citasRouter)

Archivo 4 — tests/citas.test.ts

Copia el patrón de tests/disponibilidad.test.ts. Usa fechas con offsets +10 a +16
para no chocar con las otras pruebas y limpia solo las citas de esas fechas.
Casos:
1. Reserva válida → 201, código que cumple /^[A-HJ-NP-Z2-9]{6}$/, estado pendiente;
   después GET /api/disponibilidad ya no incluye esa hora.
2. Cita de 10:00 (30 min) y se intenta 09:30 con servicio de 30 min → 409
   HORARIO_OCUPADO con horas_alternas no vacías.
3. Misma hora exacta (10:00) → 409.
4. Nombre de 1 carácter → 400; teléfono de 9 dígitos → 400; sin acepta_aviso → 400.
5. Hora fuera de rejilla (10:15) → 400 HORARIO_INVALIDO.
6. Domingo → 400 HORARIO_INVALIDO.
7. Una cita cancelada en esa hora no bloquea → 201.
8. Servicio de 90 min a las 18:00 → 400 HORARIO_INVALIDO (no cabe).

Al terminar:
1. Corre `npm.cmd test` y `npm.cmd run build`; pega la salida.
2. Comenta en Linear CF-07 qué hiciste, qué probaste y qué archivos tocaste.
3. NO hagas merge a main. La pantalla va en un segundo prompt.
```

## 2.3 · CF-07 parte B: pantalla de reserva

> La API ya está aprobada. Ahora solo interfaz. No tocar nada de `server/`.

```
Trabaja la parte B del ticket CF-07 de Linear ("Reservar sin traslapes"): la pantalla.
Ya estás en la rama feature/CF-07-reserva. No la cambies ni hagas merge.
PROHIBIDO tocar server/. No instales dependencias.

Archivo 1 — src/lib/api.ts (nuevo)

  export interface Servicio { id: number; slug: string; nombre: string; duracion_min: number; precio: number }
  export interface Disponibilidad { fecha: string; servicio_id: number; duracion_min: number;
    cerrado: boolean; motivo: string | null; horas: string[] }
  export interface CitaCreada { codigo: string; fecha: string; hora: string; duracion_min: number;
    estado: string; servicio: { id: number; nombre: string; precio: number } }
  export class ApiError extends Error { status: number; codigo: string; horasAlternas: string[]; }

  - getServicios(): Promise<Servicio[]>            → GET /api/servicios
  - getDisponibilidad(servicioId, fecha): Promise<Disponibilidad>
        → GET /api/disponibilidad?fecha=…&servicio_id=…
  - crearCita(datos): Promise<CitaCreada>          → POST /api/citas
  Si la respuesta no es ok, lanzar ApiError con status, el `error` del cuerpo como mensaje y
  el `codigo`; si el cuerpo trae `horas_alternas`, guardarlas en `horasAlternas`.
  Los fetch a /api son relativos (mismo origen), no uses variables de entorno.

Archivo 2 — src/lib/fecha.ts (nuevo)

  export function hoyMazatlan(): string                      // 'YYYY-MM-DD'
  export function sumarDias(fecha: string, dias: number): string   // 'YYYY-MM-DD' + n días, sin usar new Date('YYYY-MM-DD')
  export function fechaLarga(fecha: string): string
      // '2026-12-15' → 'mar 15 dic' (Intl.DateTimeFormat('es-MX',
      //   { weekday:'short', day:'numeric', month:'short', timeZone:'UTC' }) sobre Date.UTC)
  Usa Intl con timeZone 'America/Mazatlan' para hoyMazatlan, igual que server/disponibilidad.ts.

Archivo 3 — src/components/Reserva.tsx (nuevo)

Props: { servicio: Servicio | null }

Estados: fecha (por defecto hoyMazatlan()), horas [], cargandoHoras, horaElegida,
nombre, telefono, notas, aceptaAviso, enviando, error, conflicto (string | null),
alternas (string[]), creada (CitaCreada | null).

Comportamiento:
- Si no hay servicio: mensaje «Elige un servicio del catálogo para empezar.».
- Con servicio: <input type="date"> con min=hoyMazatlan() y max=sumarDias(hoy,30),
  label visible «Fecha». Al cambiar fecha o servicio, pedir getDisponibilidad.
- Horas: botones (no <select>) en una rejilla de 4 columnas en móvil; cada uno
  con aria-pressed. Si cerrado, mostrar el motivo del servidor.
  Mientras carga, «Buscando horarios…» con aria-live="polite".
- Formulario: Nombre (min 2, max 60, required), Teléfono (inputMode="tel",
  placeholder «10 dígitos», required), Notas (opcional, maxLength 200),
  check «Acepto el aviso de privacidad» (required).
  Validación en cliente solo para no enviar vacíos: nombre ≥ 2, teléfono de 10 dígitos
  tras quitar espacios y guiones, aviso marcado y hora elegida. Mensajes en español
  bajo cada campo.
- Enviar: crearCita({ servicio_id, fecha, hora, cliente_nombre, cliente_telefono,
  notas: notas.trim() || undefined, acepta_aviso }). Botón «Confirmar cita» con
  texto «Reservando…» y disabled mientras enviando.
- 409: mensaje «Ese horario se acaba de ocupar. Elige otra hora.» + los
  horas_alternas como botones que seleccionan esa hora y recargan la disponibilidad.
  Al elegir otra hora se limpia el conflicto.
- 400: mostrar el mensaje del servidor (no inventes otro texto).
- 201: sustituir el formulario por una tarjeta de confirmación:
  «✓ Cita confirmada», servicio, fechaLarga(fecha) + hora, duración,
  código en grande con font-mono y aria-label «Código de tu cita»,
  «Llega 5 minutos antes. Guarda tu código para consultar o cancelar.»,
  botón «Reservar otra cita» que vuelve al formulario vacío.
  Mueve el foco al título de la tarjeta (ref + tabIndex={-1}) al confirmar.
  NO pongas todavía el botón de WhatsApp: eso es CF-08.

Archivo 4 — src/components/Catalogo.tsx (modificar)

Agrega prop opcional onElegir?: (servicio: Servicio) => void y un botón «Elegir»
por servicio. Marca el servicio seleccionado con aria-current y borde terracota.
No cambies el resto del diseño.

Archivo 5 — src/App.tsx (modificar)

Estado servicioElegido. Pasa onElegir a Catalogo; al elegir, guarda el servicio y
haz scroll suave hasta el formulario (ref con id="reserva").
Muestra <Reserva servicio={servicioElegido} /> debajo del catálogo, en una sección
con title «Reserva tu cita».

Reglas visuales: usa solo tokens existentes (arena, arena-2, tinta, terracota, verde,
font-display, font-sans). Nada de colores hex sueltos ni librerías nuevas.
Todo el texto en español. Sin console.log.

Al terminar:
1. npm.cmd run typecheck y npm.cmd run build; pega la salida.
2. Comenta en Linear CF-07 qué pantallas y archivos tocaste.
3. NO hagas merge.
```

## 2.4 · CF-08 parte A: consultar y cancelar (servidor)

```
Trabaja el ticket CF-08 de Linear ("Código de cita y WhatsApp"), SOLO el servidor.
Ya estás en la rama feature/CF-08-codigo. No la cambies y no hagas merge.
PROHIBIDO tocar src/. No añadas dependencias.

Archivo 1 — server/citas.ts (añadir al mismo router)

const CODIGO_VALIDO = /^[A-HJ-NP-Z2-9]{6}$/
function normalizarCodigo(valor: string): string  // trim + toUpperCase()

GET /citas/:codigo
- Si no cumple CODIGO_VALIDO → 400 { error: 'Ese código no es válido', codigo: 'CODIGO_INVALIDO' }.
- Buscar `SELECT c.*, s.nombre AS servicio_nombre, s.precio AS servicio_precio
  FROM citas c JOIN servicios s ON s.id = c.servicio_id WHERE c.codigo = ?`.
- Si no existe → 404 { error: 'No encontramos esa cita', codigo: 'CITA_NO_ENCONTRADA' }.
  La respuesta no incluye ninguna otra cita ni lista nada.
- 200 con este cuerpo exacto:
  { codigo, fecha, hora, duracion_min, estado, cliente_nombre,
    servicio: { id: c.servicio_id, nombre: servicio_nombre, precio: servicio_precio } }

POST /citas/:codigo/cancelar
- Mismo 400 y mismo 404 que arriba.
- En una transacción (BEGIN IMMEDIATE):
  · estado 'pendiente' o 'confirmada' → UPDATE estado = 'cancelada' y COMMIT.
  · estado 'cancelada' → ROLLBACK y 409
    { error: 'Esta cita ya está cancelada', codigo: 'NO_SE_PUEDE_CANCELAR', estado: 'cancelada' }.
  · estado 'atendida' → 409 { error: 'Esta cita ya se atendió', codigo: 'NO_SE_PUEDE_CANCELAR', estado: 'atendida' }.
  · estado 'no_asistio' → 409 { error: 'Esta cita se marcó como no asistida', codigo: 'NO_SE_PUEDE_CANCELAR', estado: 'no_asistio' }.
- 200 con el mismo cuerpo que el GET, ya con estado 'cancelada'.

Archivo 2 — tests/citas-codigo.test.ts (nuevo)

Copia el patrón de tests/citas.test.ts (imports dinámicos con NODE_ENV=test,
fechas con offset +10 en adelante, limpieza en cada prueba y en `after`).
Reutiliza el servicio de 30 min que ya existe.

1. Reservar por API y luego GET /api/citas/:codigo → 200 con servicio, fecha, hora y estado 'pendiente'.
2. Código inexistente 'ZZZZZZ' → 404 CITA_NO_ENCONTRADA y el cuerpo NO trae `cliente_nombre`.
3. Código con formato inválido ('abc', '123456') → 400 CODIGO_INVALIDO.
4. El código se acepta en minúsculas y con espacios (' ab12cd ') → 200 (se normaliza).
5. Cancelar → 200 estado 'cancelada'; después GET /api/disponibilidad ya ofrece esa hora.
6. Cancelar dos veces → el segundo intento 409 NO_SE_PUEDE_CANCELAR.
7. Cancelar una cita 'atendida' (insertada directo en la base) → 409.

Al terminar: npm.cmd test y npm.cmd run build, pega la salida,
comenta en Linear CF-08 y NO hagas merge.
```

---

## 2.5 · CF-08 parte B: pantalla de consulta y botón de WhatsApp

```
Parte B del ticket CF-08. Rama feature/CF-08-codigo. PROHIBIDO tocar server/.
No añadas dependencias.

Archivo 1 — src/lib/whatsapp.ts (nuevo)

  export function mensajeConfirmacion(cita: CitaCreada): string
  // `Hola Salón Aurora, confirmo mi cita con código ${cita.codigo}: ${cita.servicio.nombre}
  //  el ${fechaLarga(cita.fecha)} a las ${cita.hora}.`
  export function enlaceWhatsapp(texto: string): string | null
  // const numero = import.meta.env.VITE_WHATSAPP_SALON
  // si no hay número o está vacío → null; si hay → `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`

Archivo 2 — src/lib/api.ts (añadir)

  export interface CitaDetalle { codigo: string; fecha: string; hora: string; duracion_min: number;
    estado: 'pendiente' | 'confirmada' | 'atendida' | 'cancelada' | 'no_asistio';
    cliente_nombre: string; servicio: { id: number; nombre: string; precio: number } }
  getCita(codigo: string): Promise<CitaDetalle>      → GET /api/citas/:codigo
  cancelarCita(codigo: string): Promise<CitaDetalle> → POST /api/citas/:codigo/cancelar
  (usa encodeURIComponent sobre el código)

Archivo 3 — src/components/ConsultaCita.tsx (nuevo)

- Campo «Código de tu cita» (maxLength 8) + botón «Buscar cita». Al enviar, getCita.
- El campo se escribe en mayúsculas (al onChange: value.toUpperCase()).
- 404 / 400: mostrar el mensaje del servidor («No encontramos esa cita…»).
- Encontrada: tarjeta con servicio, fechaLarga + hora, duración, precio, «A nombre de»
  y una etiqueta de estado con color: pendiente/confirmada → verde, cancelada →
  tinta suave, atendida → verde oscuro, no_asistio → terracota.
- Botón «Cancelar cita» (solo si estado es pendiente o confirmada). Al pulsarlo
  aparece una confirmación en línea: «¿Cancelar tu cita del {fecha} a las {hora}?
  Se libera el horario.» con «Sí, cancelar» y «No, volver». Nunca uses window.confirm.
- Cancelada con éxito: la tarjeta se actualiza a estado cancelada y se muestra
  «Tu cita quedó cancelada. El horario ya está libre.»
- Si el servidor responde 409, muestra su mensaje y refresca con getCita.
- Botón «Enviar por WhatsApp» con enlaceWhatsapp(mensaje…), target="_blank"
  rel="noreferrer noopener"; si enlaceWhatsapp devuelve null, no renderices el botón.

Archivo 4 — src/components/Reserva.tsx (modificar)

En la tarjeta de confirmación, debajo del código, añade «Enviar por WhatsApp» con
enlaceWhatsapp(mensajeConfirmacion(creada)) y la misma condición de ocultar si es null.
No cambies nada más.

Archivo 5 — src/App.tsx (modificar)

Nueva sección con id="consulta", título «Consultar o cancelar mi cita» y
<ConsultaCita />, debajo de la de reserva.

Al terminar: npm.cmd run typecheck y npm.cmd run build, pega la salida,
comenta en Linear CF-08 y NO hagas merge.
```

---

## 2.6 · CF-09 parte A: agenda del día (servidor)

```
Trabaja el ticket CF-09 de Linear ("Agenda del día (panel)"), SOLO el servidor.
Ya estás en la rama feature/CF-09-panel. No la cambies y no hagas merge.
PROHIBIDO tocar src/. No añadas dependencias.

Archivo 1 — server/admin.ts (nuevo, completo)

  import { Router } from 'express'
  import { db } from './db.ts'
  import { requiereAdmin } from './auth.ts'

  export const adminRouter = Router()

  adminRouter.get('/admin/citas', requiereAdmin, (req, res) => { ... })

Reglas del endpoint:
- `fecha` llega en la query. Sin fecha → usar la fecha de HOY en hora de Culiacán
  (reutiliza getFechaLocalMazatlan de server/disponibilidad.ts, no la reimplementes).
- Formato distinto de YYYY-MM-DD o fecha inexistente → 400
  { error: 'La fecha no es válida', codigo: 'FECHA_INVALIDA' }.
- Citas del día ordenadas por hora ASC:
  SELECT c.id, c.codigo, c.hora, c.duracion_min, c.cliente_nombre, c.cliente_telefono,
         c.notas, c.estado, s.id AS servicio_id, s.nombre AS servicio_nombre,
         s.precio AS servicio_precio
  FROM citas c JOIN servicios s ON s.id = c.servicio_id
  WHERE c.fecha = ? ORDER BY c.hora ASC
- Resumen calculado en JS sobre esa misma lista (no otra consulta):
  total, pendientes, confirmadas, atendidas, canceladas, no_asistio,
  ingreso_estimado = suma de servicio_precio de las citas en estado
  'pendiente', 'confirmada' o 'atendida'  (las canceladas y las no_asistio NO suman).
- 200 con este cuerpo exacto:
  { fecha,
    resumen: { total, pendientes, confirmadas, atendidas, canceladas, no_asistio,
               ingreso_estimado },
    citas: [ { id, codigo, hora, duracion_min, cliente_nombre, cliente_telefono,
               notas, estado,
               servicio: { id, nombre, precio } } ] }
- Sin citas ese día → 200 con `citas: []` y todos los contadores en 0.
- Sin cabecera X-Admin-Token o con una distinta de ADMIN_TOKEN → 401
  { error: 'No autorizado', codigo: 'NO_AUTORIZADO' } (ya lo hace requiereAdmin).

Archivo 2 — server/index.ts (modificar)
  import { adminRouter } from './admin.ts'
  app.use('/api', adminRouter)          // junto a los otros routers

Archivo 3 — tests/admin-citas.test.ts (nuevo)
Copia el patrón de tests/citas.test.ts (imports dinámicos con NODE_ENV=test,
fechas con offset +10 en adelante, limpieza en cada prueba y en `after`).
En cada prueba define process.env.ADMIN_TOKEN = 'clave-de-prueba' ANTES de importar
server/index.ts, y manda la cabecera con .set('X-Admin-Token', 'clave-de-prueba').

1. Sin cabecera → 401 NO_AUTORIZADO.
2. Cabecera con otra clave → 401.
3. Tres citas insertadas a las 09:00, 11:00 y 10:00 → llegan ordenadas 09:00, 10:00, 11:00
   con nombre, teléfono, servicio y estado.
4. Resumen: 4 citas (pendiente $250, confirmada $300, cancelada $900, no_asistio $250)
   → total 4, pendientes 1, confirmadas 1, canceladas 1, no_asistio 1,
     ingreso_estimado 550 (solo la pendiente y la confirmada).
5. `fecha=2026-13-45` y `fecha=mañana` → 400 FECHA_INVALIDA.
6. Día sin citas → 200, citas vacías y todos los contadores en 0.
7. Sin `fecha` en la query → 200 y devuelve el día de hoy (comprueba que `fecha`
   es igual a la de hoy en Culiacán, sin depender de la zona horaria del equipo).

Al terminar: npm.cmd test y npm.cmd run build, pega la salida,
comenta en Linear CF-09 y NO hagas merge.
```

---

## 2.7 · CF-09 parte B: pantalla del panel (protegida con clave)

```
Parte B del ticket CF-09. Rama feature/CF-09-panel. PROHIBIDO tocar server/.
No añadas dependencias. No metas la clave del panel en el código ni en VITE_*.

Archivo 1 — src/lib/api.ts (añadir)

  export interface CitaAgenda { id: number; codigo: string; hora: string;
    duracion_min: number; cliente_nombre: string; cliente_telefono: string;
    notas: string | null; estado: EstadoCita;
    servicio: { id: number; nombre: string; precio: number } }
  export interface ResumenDia { total: number; pendientes: number; confirmadas: number;
    atendidas: number; canceladas: number; no_asistio: number; ingreso_estimado: number }
  export interface AgendaDia { fecha: string; resumen: ResumenDia; citas: CitaAgenda[] }
  getAgenda(fecha: string, token: string): Promise<AgendaDia>
  // GET /api/admin/citas?fecha=... con cabecera { 'X-Admin-Token': token }

Archivo 2 — src/components/Panel.tsx (nuevo)

- La clave NO viaja en el bundle: un campo «Clave del panel» (type="password") y el
  botón «Entrar». Al entrar bien se guarda en `sessionStorage` con la clave
  `citafacil-admin` y se carga la agenda. Al abrir, si ya hay clave guardada, se usa
  directamente.
- 401: mensaje «Esa clave no es correcta» y se borra la clave guardada.
- Cabecera del panel: «Hoy · {fechaLarga}» con botones «← Día anterior»,
  «Día siguiente →» y un input type="date" para saltar a una fecha.
- Línea de resumen: «{total} citas · {atendidas} atendidas · ${ingreso_estimado} estimado».
- Tabla (o lista en móvil) ordenada por hora con: hora, clienta, servicio, teléfono
  (enlace `tel:`), estado con la misma etiqueta de color que ConsultaCita.
- Día sin citas: «No hay citas ese día».
- Botón «Salir» que borra la clave de sessionStorage y vuelve al formulario.
- No uses window.confirm ni alert. Sin console.log.

Archivo 3 — src/App.tsx (modificar)
- Enrutado mínimo por hash: si `location.hash === '#panel'`, la página muestra la
  cabecera y <Panel /> y NO las secciones públicas. Escucha `hashchange` para cambiar
  sin recargar. En cualquier otro hash, el sitio público como hasta ahora.
- Si `#panel` no está en el hash, nada cambia.

Al terminar: npm.cmd run typecheck y npm.cmd run build, pega la salida,
comenta en Linear CF-09 y NO hagas merge.
```

---

## 2.8 · CF-10 parte A: cambiar el estado de una cita (servidor)

```
Trabaja el ticket CF-10 de Linear ("Cambiar estado y cancelar"), SOLO el servidor.
Estás en la rama feature/CF-10-estados. No la cambies y no hagas merge.
PROHIBIDO tocar src/. No añadas dependencias.

Archivo 1 — server/admin.ts (añadir al mismo router, debajo de GET /admin/citas)

  const ESTADOS_VALIDOS = ['pendiente', 'confirmada', 'atendida', 'cancelada', 'no_asistio']
  const ESTADOS_ACTIVOS = ['pendiente', 'confirmada', 'atendida']

  adminRouter.patch('/admin/citas/:id', requiereAdmin, (req, res) => { ... })

Reglas:
- id que no sea entero positivo → 400 { error: 'La cita no es válida', codigo: 'ID_INVALIDO' }.
- `estado` del cuerpo fuera de ESTADOS_VALIDOS → 400
  { error: 'Ese estado no existe', codigo: 'ESTADO_INVALIDO' }.
- Cita inexistente → 404 { error: 'No encontramos esa cita', codigo: 'CITA_NO_ENCONTRADA' }.
- Dentro de BEGIN IMMEDIATE:
  · Si el estado actual es igual al nuevo → ROLLBACK y 200 con la cita (idempotente).
  · Si el estado actual es 'cancelada' y el nuevo es otro → ROLLBACK y 409
    { error: 'Una cita cancelada no se puede reabrir', codigo: 'TRANSICION_INVALIDA',
      estado: 'cancelada' }.
  · Si el nuevo estado es activo y el actual NO lo era (no_asistio → activo), comprobar
    que el horario sigue libre: misma regla de traslape de POST /api/citas
    (intervalos [inicio, fin) contra citas activas y contra bloqueos del día), pero
    EXCLUYENDO la propia cita (`AND id <> ?`). Si choca → 409
    { error: 'Esa hora ya está ocupada por otra cita', codigo: 'HORARIO_OCUPADO',
      horas_alternas: [...] } reutilizando horasAlternas.
  · UPDATE citas SET estado = ? WHERE id = ? y COMMIT.
- 200 con la cita actualizada con la MISMA forma que un elemento de `citas` del GET:
  { id, codigo, hora, duracion_min, cliente_nombre, cliente_telefono, notas, estado,
    servicio: { id, nombre, precio } }  (haz un helper y úsalo en los dos sitios).

Archivo 2 — tests/admin-estado.test.ts (nuevo)
Copia el patrón de tests/admin-citas.test.ts (NODE_ENV=test, ADMIN_TOKEN de prueba,
fechas +10, limpieza en cada prueba y en `after`). Inserta las citas directamente en
la base con un helper, no por la API pública.

1. Sin X-Admin-Token → 401.
2. `{ estado: 'desayunando' }` → 400 ESTADO_INVALIDO.
3. id 999999 → 404 CITA_NO_ENCONTRADA.
4. pendiente → atendida → 200, estado 'atendida' y el resumen del GET ya cuenta 1 atendida.
5. cancelada → atendida → 409 TRANSICION_INVALIDA y en la base sigue 'cancelada'.
6. Cancelar desde el panel: pendiente → cancelada → 200 y después
   `/api/disponibilidad?fecha=…&servicio_id=…` ya ofrece esa hora.
7. no_asistio → atendida cuando otra cita activa ocupa esa hora → 409 HORARIO_OCUPADO;
   y la misma transición sin conflicto → 200.
8. Repetir el mismo estado (atendida → atendida) → 200 y no rompe nada.

Al terminar: npm.cmd test y npm.cmd run build, pega la salida,
comenta en Linear CF-10 y NO hagas merge.
```

---

## 2.9 · CF-10 parte B: el estado se cambia desde la tabla del panel

```
Parte B del ticket CF-10. Rama feature/CF-10-estados. PROHIBIDO tocar server/.
No añadas dependencias.

Archivo 1 — src/lib/api.ts (añadir)

  cambiarEstado(id: number, estado: EstadoCita, token: string): Promise<CitaAgenda>
  // PATCH /api/admin/citas/:id con { estado } y la cabecera X-Admin-Token

Archivo 2 — src/components/Panel.tsx (modificar la columna Estado)

- En cada fila, debajo de la etiqueta de estado, un <select> con las cinco opciones
  (pendiente, confirmada, atendida, cancelada, no asistió) y aria-label
  «Cambiar el estado de la cita de {nombre}».
- Al elegir un estado distinto:
  · Si es 'cancelada', NO se manda nada: aparece debajo de la fila
    «¿Cancelar la cita de {nombre} de las {hora}? Se libera el horario.»
    con «Sí, cancelar» y «No, volver» (nunca window.confirm).
  · Cualquier otro estado se guarda al momento.
- Mientras guarda, el select de esa fila queda deshabilitado.
- Si el servidor responde 409 o 400, se muestra su mensaje bajo la fila, el select
  vuelve al estado anterior y la agenda NO se recarga.
- Si va bien, se recarga la agenda del día (para que el resumen y las etiquetas
  cuadren) y se anuncia con aria-live «Estado actualizado».
- Al cambiar de día se cierra cualquier confirmación pendiente.

Al terminar: npm.cmd run typecheck y npm.cmd run build, pega la salida,
comenta en Linear CF-10 y NO hagas merge.
```

---

## 3 · Corregir según la revisión

```
Revisé tu trabajo del ticket CF-07 y encontré esto:

[pegar el comentario de revisión, textual]

Corrige exactamente eso, sin tocar lo demás. Explica la causa del error, agrega o
ajusta la prueba que lo habría detectado, corre `npm test` y actualiza el ticket con
la evidencia. Sigue en la misma rama.
```

---

## 4 · Escribir las pruebas (fase 4)

```
Lee docs/04-PRUEBAS.md y el código actual.

Implementa las pruebas CP-01 a CP-16 con node:test y supertest, usando una base
temporal por prueba (no la base de desarrollo).

Requisitos:
- Cada caso debe fallar si se quita la validación que prueba (compruébalo con uno).
- Nombres en español: "rechaza traslape parcial al inicio".
- `npm test` debe terminar en verde y mostrar 16 pruebas.

Entrégame la salida y una tabla de caso → archivo → resultado.
```

---

## 5 · Corregir un bug encontrado al probar

```
Bug B-01: un tinte de 90 min a las 10:00 no bloquea las 11:00; solo se compara la
hora de inicio.

1. Reproduce el bug con una prueba que falle (CP-03).
2. Corrige comparando intervalos [inicio, fin), no horas sueltas.
3. Verifica que CP-07 (citas contiguas) siga pasando: no queremos bloquear de más.
4. Explica en el ticket por qué pasó y cómo se evita que vuelva.
```

---

## 6 · Desplegar

```
Prepara el despliegue de producción:

1. Revisa que `npm run build` y `npm test` pasen.
2. Deja `npm start` sirviendo API + dist en un solo puerto.
3. Crea `.env.example` con ADMIN_TOKEN y PORT (sin valores reales).
4. Escribe en docs/05-IMPLEMENTACION.md los pasos exactos que ejecutaste.
5. No subas el `.db` ni el `.env` al repositorio.

Dame la lista de comprobación para verificar en producción, con la URL de cada prueba.
```

---

## Reglas para dirigir a Hermes

1. **Un ticket por prompt.** «Hazme todo» produce código que nadie revisa.
2. **Cita el documento**, no la memoria: `docs/02-DISENO.md`, regla 4.
3. **Pide la salida de los comandos**, no «ya quedó».
4. **Prohíbe el merge**: la decisión es humana.
5. **Si se desvía**, no discutas: acota («solo el endpoint, sin interfaz») y vuelve.
6. **Guarda cada prompt y respuesta** en el ticket: es la evidencia de que la IA trabajó.
