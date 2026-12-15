// Cierra en Linear los tickets del sprint según lo acordado con el equipo.
// Uso: npm.cmd exec -- node --env-file=.env scripts/cierre-linear.mjs
// Requiere LINEAR_API_KEY en .env (ignorado por git). Nunca imprime la llave.
import process from 'node:process'

const LLAVE = process.env.LINEAR_API_KEY
if (!LLAVE) {
  console.error('Falta LINEAR_API_KEY en el entorno (.env).')
  process.exit(1)
}

const URL_API = 'https://api.linear.app/graphql'

async function gql(consulta, variables = {}) {
  const res = await fetch(URL_API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: LLAVE },
    body: JSON.stringify({ query: consulta, variables }),
  })
  const cuerpo = await res.json()
  if (cuerpo.errors) throw new Error(JSON.stringify(cuerpo.errors))
  return cuerpo.data
}

// Comentario de cierre por ticket: qué se hizo y cómo se comprobó.
const CIERRES = {
  'CF-01': 'Hecho: entrevista con la dueña y requisitos en `docs/01-ANALISIS.md` (guion y respuestas, requisitos funcionales y no funcionales, historias US-01…US-08 y alcance). Evidencia E-04.',
  'CF-02': 'Hecho: alcance del MVP congelado (`docs/01-ANALISIS.md` §5) y 19 tickets en Linear. CR-03 (aviso por correo) quedó rechazado del sprint y pasó a CF-19.',
  'CF-03': 'Hecho: modelo de datos y contrato de API en `docs/02-DISENO.md` §3-5, con las 10 reglas de negocio numeradas y los códigos de error de cada endpoint.',
  'CF-04': 'Hecho: wireframes (§6) y sistema visual con tokens de color y tipografía (§7), revisados antes de programar. Evidencia E-07.',
  'CF-05': 'Hecho: `GET /api/servicios` devuelve los 5 servicios con duración y precio. Aprobado por el líder y mergeado en `4a8295e`. Verificado en producción dentro del catálogo del sitio.',
  'CF-06': 'Hecho: `GET /api/disponibilidad` aplica las reglas 1-5 (horario 09:00-19:00, domingo cerrado, anticipación de 2 h, traslape por intervalos y bloqueos). Merge `9c8997d`. Comprobado en producción: el 14/12 por la tarde ya no ofrecía horas.',
  'CF-07': 'Hecho: `POST /api/citas` valida con zod, comprueba traslape en transacción y responde 409 `HORARIO_OCUPADO` con 3 horas alternas. Merge `e05fcdc`. Probado en producción con la reserva real XJ5WCY.',
  'CF-08': 'Hecho: `GET /api/citas/:codigo` normaliza el código y devuelve la cita con su servicio; el enlace de WhatsApp arma el mensaje prellenado. Merge `d6f4265`. La clienta consultó su cita por código en producción.',
  'CF-09': 'Hecho: `GET /api/admin/citas?fecha=` protegido con `X-Admin-Token` y pantalla de agenda con resumen. Merge `79c1d22`. En producción: panel sin clave 401; con clave, fila con hora, clienta, servicio y teléfono.',
  'CF-10': 'Hecho: `PATCH /api/admin/citas/:id` cambia pendiente/confirmada/atendida/cancelada/no asistió; cancelar libera la hora y no se puede reabrir una cancelada. Merge `c79d3e5`. Probado en producción: atendida sube el cobrado; al volver a pendiente baja.',
  'CF-11': 'Hecho: bloqueos por rango y día completo, sin encimarse con citas activas ni con otro bloqueo. Merge `09f7431`. Probado en producción: 21/12 14:00-15:00 dejó de ofrecer 13:30, 14:00 y 14:30.',
  'CF-12': 'Hecho: `GET /api/admin/reporte?fecha=` con estimado, cobrado, pendientes y desglose por servicio. Merge `407609d`. En producción: 1 atendida = cobrado $300; al volver a pendiente, $0 con «Por atender: 1 cita».',
  'CF-18': 'Hecho: los domingos no se ofrecen (regla 1) y los códigos de error de `POST /api/citas` quedaron fijos: `DATOS_INVALIDOS`, `HORARIO_INVALIDO`, `DIA_CERRADO`, `FECHA_INVALIDA`, `FUERA_DE_HORARIO`, `MUY_PRONTO`, `SERVICIO_NO_ENCONTRADO`, `HORARIO_OCUPADO`. Merge `b5aa037`. Cubierto por las pruebas automáticas.',
  'CF-14': 'Hecho: B-01 corregido comparando intervalos completos (un Peinado de 45 min a las 13:30 ya no se encima con las 14:00) y la barra de confirmar queda fija abajo en móvil. Merge `a221640`. Comprobado en producción: 13:30 y 14:30 no se ofrecen junto a una cita de 14:00.',
  'CF-13': 'Hecho: 72 pruebas automáticas (70 pasan, 2 se omiten según la hora por la regla de las 2 h) y checklist manual CP-17 a CP-20 ejecutado en producción. Merge `8059734`.',
  'CF-15': 'Hecho: publicado en Render con HTTPS en `https://citafacil-ojkm.onrender.com` y verificado desde fuera (salud, servicios, portada, ruta profunda, 401 del panel, 400 de validación, http→https). Merges `e78475c`, `5793d30` (build con devDependencies) y `94a11db` (número de WhatsApp en el plano).',
  'CF-16': 'Hecho: `docs/MANUAL-DUENA.md` (una página + capacitación de 15 min), `docs/ACTA-ENTREGA.md` con URL y repo, y checklist firmado. Merge `33cc721`.',
  'CF-17': 'Hecho: `docs/GUION-DEMO.md` con 9 bloques cronometrados y `scripts/ensayo-demo.ts`, que recorre los 11 pasos en 137 ms y deja la base limpia. Merge `c43f5bd`.',
  'CF-19': 'Queda fuera del MVP por decisión de la clienta: el aviso por correo al reservar no entra en el alcance acordado (CR-03 rechazado del sprint). Se deja en Backlog para una etapa posterior.',
}

const datos = await gql(`query {
  viewer { organization { urlKey teams(first: 5) { nodes { id key name states { nodes { id name type } } } } } }
}`)

const equipos = datos.viewer.organization.teams.nodes
if (equipos.length === 0) throw new Error('La cuenta no tiene equipos.')
const equipo = equipos[0]
const enCurso = equipo.states.nodes.find((e) => e.type === 'completed')

const problemas = await gql(
  `query($teamId: String!) { team(id: $teamId) { issues(first: 100) { nodes { id identifier title state { name } } } } }`,
  { teamId: equipo.id },
)

// En Linear el identificador es OCT-n y el título empieza por «CF-xx»; se busca por título.
const porClave = new Map()
for (const problema of problemas.team.issues.nodes) {
  const clave = problema.title.match(/^(CF-\d{2})/)?.[1]
  if (clave && !porClave.has(clave)) porClave.set(clave, problema)
}
const resultados = []

for (const [clave, comentario] of Object.entries(CIERRES)) {
  const problema = porClave.get(clave)
  if (!problema) {
    resultados.push(`${clave}: no encontrado`)
    continue
  }
  const destino = clave === 'CF-19' ? null : enCurso
  if (destino) {
    await gql(`mutation($id: String!, $stateId: String!) { issueUpdate(id: $id, input: { stateId: $stateId }) { success } }`, {
      id: problema.id,
      stateId: destino.id,
    })
  }
  await gql(`mutation($issueId: String!, $body: String!) { commentCreate(input: { issueId: $issueId, body: $body }) { success } }`, {
    issueId: problema.id,
    body: comentario,
  })
  resultados.push(`${clave}: ${destino ? 'Done' : 'sin cambio de estado'} + comentario`)
}

console.log(`Equipo: ${equipo.name} (${equipo.key}) · estado destino: ${enCurso?.name ?? 'no hay'}`)
for (const linea of resultados) console.log(' -', linea)
