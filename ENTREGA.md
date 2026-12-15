# Entrega · CitaFácil

> Documento de portada para la calificación. Todo lo demás está enlazado aquí.

**Proyecto:** CitaFácil — sistema de reservas para el Salón Aurora (negocio ficticio)
**Materia:** desarrollo de software en parejas, 5 fases
**Periodo:** 11 al 16 de diciembre de 2026 (plan comprimido de 6 días)
**Equipo:** 2 personas + 1 agente de IA

| Rol | Quién | Qué hizo |
|---|---|---|
| Cliente / dueña del salón (Aurora Núñez) | Integrante A: ______________________ | Pidió funciones, priorizó, probó y aceptó o pidió cambios |
| Líder técnico / QA | Integrante B: ______________________ | Escribió los tickets, revisó el trabajo del agente, definió pruebas y desplegó |
| Desarrollador | Hermes Agent (IA) | Implementó los tickets, corrigió los bugs y documentó cada cambio |

Los roles se intercambiaron en el segundo sprint; el detalle está en
`docs/03-DESARROLLO.md`.

---

## 1. Enlaces

| Qué | Dónde |
|---|---|
| **Sitio en producción** | https://citafacil-ojkm.onrender.com |
| Panel de administración | https://citafacil-ojkm.onrender.com/#panel (clave entregada aparte) |
| **Repositorio público** | https://github.com/Octavioo5/citafacil |
| Gestión (Linear) | workspace `octaviolopez`, proyecto **CitaFácil** (19 tickets) |
| Documentación | carpeta `docs/` de este repositorio |
| Evidencias | carpeta `evidencias/` |
| Documento único | `CitaFacil-proyecto.pdf` (70 páginas): las 5 fases y el anexo de evidencias |

El repositorio es público: se puede revisar el historial, las 15 ramas
(`feature/CF-…`, `fix/…`) y los merges ticket por ticket.

---

## 2. Las 5 fases

| Fase | Documento | Qué contiene |
|---|---|---|
| 1. Análisis | `docs/01-ANALISIS.md` | Entrevista con la dueña, requisitos funcionales y no funcionales, 9 historias con criterios de aceptación, alcance congelado |
| 2. Diseño | `docs/02-DISENO.md` | Arquitectura, modelo de datos, 10 reglas de negocio, contrato de API, wireframes y 8 ADRs |
| 3. Desarrollo | `docs/03-DESARROLLO.md` | Plan de sprints, prompts a Hermes, bitácora de revisión y corrección de los 14 tickets, hashes de merge |
| 4. Pruebas | `docs/04-PRUEBAS.md` | Estrategia, 16 casos, matriz de trazabilidad, resultados y registro de bugs |
| 5. Implementación | `docs/05-IMPLEMENTACION.md` | Despliegue, datos iniciales, respaldo, manual de la dueña, capacitación, acta y retrospectiva |

Apoyo: `docs/EVIDENCIAS.md` (índice de capturas), `docs/GUION-DEMO.md` (demostración
de 9 bloques), `docs/MANUAL-DUENA.md` (uso en una página) y `docs/GUIA-LINEAR.md`
(configuración del tablero).

---

## 3. Evidencias

19 de las 22 evidencias planeadas se entregan como archivo; las otras 3 se sustituyen
por documentos del repositorio (se indica en cada renglón).

| # | Evidencia | Archivo |
|---|---|---|
| E-01 | Hermes instalado y respondiendo | `e01-hermes-version.png` |
| E-02 | Linear conectado a Hermes | `e02-linear-conectado.png` |
| E-03 | Proyecto y backlog en Linear | `e03-tablero.png` |
| E-04 | Entrevista con la clienta | `e04-entrevista.md` |
| E-05 | Alcance e historias aprobadas | `e05-historias.png` |
| E-06 | Modelo de datos | `e06-modelo.png` |
| E-07 | Wireframes | `e07-wireframes.png` |
| E-08 | ADRs del diseño | `e08-adr.png` |
| E-09 | Ticket leído y resuelto por Hermes | `e09-ticket-hermes.png` |
| E-10 | Comentario de revisión del líder | `e10-revision.png` |
| E-11 | Solicitud de cambio de la clienta | `e11-cambio.png` (y `e11b-cr03-rechazado.png`) |
| E-12 | Ramas y commits por ticket | `e12-git-log.png` |
| E-13 | Pantallas del producto | `e13-reserva.png`, `e13-confirmacion.jpg`, `e13-consulta.jpg`, `e13-panel.jpg`, `e13-panel-estados.jpg`, `e13-panel-bloqueos.jpg`, `e13-panel-reporte.jpg`, `e13-catalogo.png` |
| E-14 | `npm test` en verde | `e14-tests.png` |
| E-15 | Bug reproducido y corregido | `e15-bug-antes.jpg`, `e15-bug-despues.jpg` |
| E-16 | Checklist manual | sin imagen: `docs/CHECKLIST-MANUAL.md` |
| E-17 | Matriz de trazabilidad | `e17-matriz.png` |
| E-18 | Producción con HTTPS | `e18-produccion.png` |
| E-19 | Cita real creada desde el celular | `e19-cita-real.png` |
| E-20 | Capacitación | sin imagen: `docs/MANUAL-DUENA.md` |
| E-21 | Acta de entrega | sin imagen: `docs/ACTA-ENTREGA.md` |
| E-22 | Retrospectiva | `e22-retro.png` |

---

## 4. Cómo comprobarlo en 5 minutos

1. Abrir https://citafacil-ojkm.onrender.com y reservar una cita (cualquier servicio,
   día y hora libres). Sale un código de 6 caracteres.
2. Consultar la cita con ese código.
3. Entrar al panel con la clave y ver la cita en la agenda, marcarla atendida y
   revisar el reporte.
4. En el repositorio: `npm.cmd install` y `npm.cmd test` → 72 casos, 0 fallos.

---

## 5. Limitaciones conocidas

| Limitación | Motivo | Estado |
|---|---|---|
| Las citas se pierden al reiniciar el servicio | plan gratuito de Render con disco efímero (ADR-008) | documentado y aceptado |
| No hay aviso por correo al reservar | rechazado del MVP por tiempo y dependencia externa (CF-19) | en Backlog |
| No hay pagos en línea | el salón cobra en el local | fuera del alcance |
| No hay videos de capacitación | se añadirán si la clienta los pide | no bloquea |

---

## 6. Herramientas

- **Gestión:** Linear (proyecto CitaFácil, ciclos e issues CF-01…CF-19).
- **Agente:** Hermes Agent (Nous Research) conectado a Linear por API.
- **Código:** React + Vite + TypeScript, Express + `node:sqlite`, zod; un solo servicio.
- **Pruebas:** `node:test` y `supertest` (72 casos).
- **Despliegue:** Render (plan gratuito) con HTTPS.
- **Control de versiones:** Git, una rama por ticket y merge `--no-ff` a `master`.
