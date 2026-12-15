// Arma un único PDF con las 5 fases y las evidencias.
// Requiere: npm.cmd install marked --no-save
// Uso: node scripts/generar-pdf-entrega.mjs  y luego imprimir dist/entrega.html con Edge.
import { readFile, writeFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { marked } from 'marked'

const raiz = process.cwd()
const documentos = [
  'docs/00-PROYECTO.md',
  'docs/01-ANALISIS.md',
  'docs/02-DISENO.md',
  'docs/03-DESARROLLO.md',
  'docs/04-PRUEBAS.md',
  'docs/05-IMPLEMENTACION.md',
  'docs/EVIDENCIAS.md',
  'docs/MANUAL-DUENA.md',
  'docs/GUION-DEMO.md',
  'docs/ACTA-ENTREGA.md',
  'docs/CHECKLIST-MANUAL.md',
  'docs/CONFIGURACION.md',
  'docs/GUIA-LINEAR.md',
  'evidencias/e04-entrevista.md',
]

const leyendas = {
  'e01-hermes-version.png': 'E-01 · Hermes v1.0.2 instalado y respondiendo sobre el repositorio',
  'e02-linear-conectado.png': 'E-02 · Hermes leyendo los tickets de Linear',
  'e03-tablero.png': 'E-03 · Proyecto CitaFácil en Linear: 18 en Done y 1 en Backlog',
  'e05-historias.png': 'E-05 · Alcance del MVP aprobado por la clienta',
  'e06-modelo.png': 'E-06 · Modelo de datos (server/schema.sql)',
  'e07-wireframes.png': 'E-07 · Wireframes de las pantallas',
  'e08-adr.png': 'E-08 · Decisiones de arquitectura ADR-001 a ADR-008',
  'e09-ticket-hermes.png': 'E-09 · Hermes leyendo el ticket CF-07 y resumiéndolo',
  'e10-revision.png': 'E-10 · Comentario de revisión del líder técnico',
  'e11-cambio.png': 'E-11 · Solicitud de cambio CR-01 aceptada',
  'e11b-cr03-rechazado.png': 'E-11b · Solicitud CR-03 rechazada con su motivo',
  'e12-git-log.png': 'E-12 · Ramas por ticket en GitHub',
  'e13-catalogo.png': 'E-13 · Catálogo de servicios',
  'e13-confirmacion.jpg': 'E-13 · Confirmación con código y botón de WhatsApp',
  'e13-consulta.jpg': 'E-13 · Consulta de la cita por código',
  'e13-panel.jpg': 'E-13 · Agenda del día en el panel',
  'e13-panel-bloqueos.jpg': 'E-13 · Bloqueos con su motivo',
  'e13-panel-estados.jpg': 'E-13 · Cambio de estado de una cita',
  'e13-panel-reporte.jpg': 'E-13 · Reporte del día con el ingreso cobrado',
  'e13-reserva.jpg': 'E-13 · Reserva desde el celular',
  'e13-reserva.png': 'E-13 · Rejilla de horas en producción',
  'e14-tests.png': 'E-14 · npm test: 72 casos, 70 pasan y 2 se omiten',
  'e15-bug-antes.jpg': 'E-15 · Bug B-01 antes de corregirlo',
  'e15-bug-despues.jpg': 'E-15 · Bug B-01 corregido',
  'e17-matriz.png': 'E-17 · Matriz de trazabilidad',
  'e18-produccion.png': 'E-18 · Sitio publicado con HTTPS',
  'e19-cita-real.png': 'E-19 · Cita real creada desde el celular',
  'e22-retro.png': 'E-22 · Retrospectiva del equipo',
}

function limpiarHtml(html) {
  return html
    .replace(/<li>\s*\[x\]\s*/gi, '<li>☑ ')
    .replace(/<li>\s*\[\s\]\s*/g, '<li>☐ ')
    .replace(/href="[^"]*\.md(#[^"]*)?"/g, 'href="#"')
}

const piezas = []
const indice = []

for (const ruta of documentos) {
  const texto = await readFile(path.join(raiz, ruta), 'utf8')
  const titulo = (texto.match(/^#\s+(.+)$/m)?.[1] ?? path.basename(ruta)).trim()
  indice.push(titulo)
  const cuerpo = limpiarHtml(marked.parse(texto, { gfm: true }))
  piezas.push(`<section class="doc">${cuerpo}</section>`)
}

const archivos = (await readdir(path.join(raiz, 'evidencias')))
  .filter((n) => /\.(png|jpe?g)$/i.test(n))
  .sort((a, b) => a.localeCompare(b, 'es'))

const figuras = archivos
  .map((nombre) => {
    const leyenda = leyendas[nombre] ?? nombre
    return `<figure class="evidencia"><img src="evidencias/${encodeURIComponent(nombre)}" alt="${leyenda}"><figcaption>${leyenda}</figcaption></figure>`
  })
  .join('\n')

const base = pathToFileURL(raiz + path.sep).href

const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<title>CitaFácil · proyecto completo</title>
<base href="${base}">
<style>
  @page { size: A4; margin: 17mm 15mm 17mm; }
  * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  body { font-family: "Segoe UI", Arial, Helvetica, sans-serif; font-size: 9.8pt; line-height: 1.45; color: #26221b; margin: 0; }
  .portada { height: 250mm; display: flex; flex-direction: column; justify-content: center; page-break-after: always; }
  .portada .marca { font-size: 9pt; letter-spacing: .22em; text-transform: uppercase; color: #8a6a2b; }
  .portada h1 { font-size: 40pt; margin: 6mm 0 2mm; letter-spacing: -.5pt; border: 0; padding: 0; page-break-before: avoid; }
  .portada .lema { font-size: 13pt; color: #6b6252; margin: 0 0 14mm; }
  .portada dl { display: grid; grid-template-columns: 34mm 1fr; gap: 3mm 4mm; font-size: 9.5pt; margin: 0 0 12mm; }
  .portada dt { color: #6b6252; }
  .portada dd { margin: 0; }
  .portada .enlace { font-family: Consolas, monospace; font-size: 8.8pt; }
  .portada .pie-portada { border-top: 1px solid #d8cdb4; padding-top: 3mm; font-size: 8.5pt; color: #6b6252; }
  .indice { page-break-after: always; }
  .indice h1 { font-size: 17pt; margin-top: 0; }
  .indice ol { margin: 4mm 0 0 6mm; padding: 0; }
  .indice li { margin: 1.6mm 0; }
  .indice .anexo { margin-top: 6mm; color: #6b6252; font-size: 9pt; }
  .doc { page-break-before: always; }
  .doc h1 { font-size: 18pt; margin: 0 0 4mm; padding-bottom: 2mm; border-bottom: 2px solid #c49a45; page-break-after: avoid; }
  h2 { font-size: 12.5pt; margin: 6mm 0 2mm; page-break-after: avoid; }
  h3 { font-size: 10.8pt; margin: 4.5mm 0 1.5mm; page-break-after: avoid; }
  p { margin: 1.8mm 0; }
  ul, ol { margin: 2mm 0 3mm 6mm; padding: 0; }
  li { margin: 0.8mm 0; }
  blockquote { margin: 3mm 0; padding: 2mm 4mm; border-left: 3px solid #d8cdb4; color: #57503f; background: #fbf8f0; }
  blockquote p { margin: 0; }
  table { width: 100%; border-collapse: collapse; margin: 3mm 0; font-size: 8.4pt; }
  tr { page-break-inside: avoid; }
  th, td { border: 1px solid #d8cdb4; padding: 1.4mm 2mm; text-align: left; vertical-align: top; }
  th { background: #f3ecdc; }
  code { font-family: Consolas, "Courier New", monospace; font-size: 8.6pt; background: #f4f1e8; padding: 0 .6mm; border-radius: 1mm; }
  pre { background: #f7f4ec; border-left: 3px solid #c9b98f; padding: 2.5mm 3.5mm; overflow-wrap: anywhere; white-space: pre-wrap; page-break-inside: avoid; }
  pre code { background: none; padding: 0; font-size: 8pt; }
  hr { border: 0; border-top: 1px solid #e3dac6; margin: 4mm 0; }
  a { color: #6b4f16; text-decoration: none; }
  .anexo-evidencia { page-break-before: always; text-align: center; }
  .anexo-evidencia > h1 { font-size: 18pt; text-align: left; border-bottom: 2px solid #c49a45; padding-bottom: 2mm; margin: 0 0 5mm; }
  figure.evidencia { margin: 0 auto 5mm; page-break-inside: avoid; }
  figure.evidencia img { max-width: 100%; max-height: 195mm; border: 1px solid #d8cdb4; }
  figure.evidencia figcaption { font-size: 8.6pt; color: #57503f; margin-top: 1.5mm; }
</style>
</head>
<body>

<div class="portada">
  <p class="marca">Proyecto escolar · desarrollo de software en parejas</p>
  <h1>CitaFácil</h1>
  <p class="lema">Sistema de reservas para el Salón Aurora · Culiacán, Sinaloa</p>
  <dl>
    <dt>Materia</dt><dd>Desarrollo de software — 5 fases</dd>
    <dt>Periodo</dt><dd>11 al 16 de diciembre de 2026</dd>
    <dt>Equipo</dt><dd>Integrante A: ______________________ (cliente)<br>Integrante B: ______________________ (líder técnico)</dd>
    <dt>Desarrollador</dt><dd>Hermes Agent (agente de IA conectado a Linear)</dd>
    <dt>Sitio publicado</dt><dd class="enlace">https://citafacil-ojkm.onrender.com</dd>
    <dt>Repositorio</dt><dd class="enlace">https://github.com/Octavioo5/citafacil</dd>
    <dt>Gestión</dt><dd>Linear — workspace octaviolopez, proyecto CitaFácil</dd>
  </dl>
  <p class="pie-portada">Documento único con las cinco fases del proyecto, sus documentos de apoyo y las 19 evidencias del proceso. Generado el 14 de diciembre de 2026.</p>
</div>

<div class="indice">
  <h1>Contenido</h1>
  <ol>
    ${indice.map((t) => `<li>${t}</li>`).join('\n    ')}
  </ol>
  <p class="anexo">Anexo · ${archivos.length} capturas de las evidencias E-01 a E-22.</p>
</div>

${piezas.join('\n')}

<section class="anexo-evidencia">
  <h1>Anexo · Evidencias</h1>
  <p>Capturas tomadas durante los seis días del proyecto. La evidencia E-04 (entrevista) va como documento en la sección anterior; E-16, E-20 y E-21 no se entregan como imagen y están documentadas en el texto.</p>
</section>

${figuras}

</body>
</html>`

const destino = path.join(raiz, 'dist', 'entrega.html')
await writeFile(destino, html, 'utf8')
console.log('HTML listo:', destino)
console.log('Documentos:', documentos.length, '· imágenes:', archivos.length)
