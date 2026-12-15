# Evidencias

> Esto es lo que se califica. No basta con decir «lo hicimos»: hay que poder mostrarlo.
> Guardar las capturas en `evidencias/` con el nombre indicado.

---

## Día 1 · Análisis

| # | Evidencia | Archivo | Dónde se ve |
|---|---|---|---|
| E-01 | Hermes instalado y respondiendo | `e01-hermes-version.png` | Terminal: `hermes --version` + un chat real |
| E-02 | Linear conectado a Hermes | `e02-linear-conectado.png` | Chat: «connect Linear» + confirmación |
| E-03 | Proyecto y backlog en Linear | `e03-tablero.png` | Tablero con las 19 tareas (18 en Done y la de CR-03 en Backlog) |
| E-04 | Entrevista con el cliente | `e04-entrevista.md` | Notas con fecha y hora |
| E-05 | Historias aprobadas | `e05-historias.png` | Linear con criterios de aceptación |

## Día 2 · Diseño

| # | Evidencia | Archivo | Qué demuestra |
|---|---|---|---|
| E-06 | Modelo de datos y diagrama | `e06-modelo.png` | Tablas, relaciones y reglas del esquema (`server/schema.sql`) |
| E-07 | Wireframes | `e07-wireframes.png` | Bocetos de catálogo, reserva, consulta y panel antes de programar |
| E-08 | ADRs revisados por el líder | `e08-adr.png` | `docs/02-DISENO.md` §8 con ADR-001 a ADR-008 y el comentario del líder |

## Días 3–4 · Desarrollo

| # | Evidencia | Archivo | Qué demuestra |
|---|---|---|---|
| E-09 | Ticket con prompt y respuesta de Hermes | `e09-ticket-hermes.png` | La IA trabajó desde Linear |
| E-10 | Comentario de revisión del líder | `e10-revision.png` | Hay revisión humana, no solo «done» |
| E-11 | Solicitud de cambio CR-01 | `e11-cambio.png` | El cliente pidió y decidió |
| E-12 | Rama y commits por ticket | `e12-git-log.png` | Trazabilidad |
| E-13 | Pantalla funcionando | `e13-reserva.png`, `e13-confirmacion.jpg`, `e13-consulta.jpg`, `e13-panel.jpg`, `e13-panel-estados.jpg`, `e13-panel-bloqueos.jpg`, `e13-panel-reporte.jpg` (catálogo en `e13-catalogo.png`) | Formulario con rejilla de horas (la de `e13-reserva.png` es ya la de producción, 19 dic), confirmación con código y botón de WhatsApp, consulta por código, agenda del panel con su resumen, el cambio de estado con su confirmación de cancelación, los horarios bloqueados con su motivo y el reporte del día con el ingreso cobrado. Capturadas desde el navegador real |

## Día 5 · Pruebas

| # | Evidencia | Archivo | Qué demuestra |
|---|---|---|---|
| E-14 | `npm test` en verde | `e14-tests.png` | 72 casos automáticos (citas, disponibilidad, catálogo, agenda, estados, bloqueos, reporte y datos iniciales). Las dos pruebas de la regla de las 2 horas se omiten cuando el reloj no permite comprobarla: «pass 71, skipped 1» por la mañana y «pass 70, skipped 2» después de las 17:00 |
| E-15 | Bug B-01 reproducido y corregido | `e15-bug-antes.jpg`, `e15-bug-despues.jpg` | B-03 en vista de 390 px: con el teclado abierto el botón «Confirmar cita» quedaba fuera de la pantalla; ahora se queda fijo en el borde inferior |
| E-16 | Checklist manual | — | **No se entrega como imagen** por decisión del equipo. Los cuatro casos (CP-17 a CP-20) se ejecutaron y quedaron anotados en `docs/CHECKLIST-MANUAL.md`, con sus capturas en E-13 y E-19 |
| E-17 | Matriz de trazabilidad llena | `e17-matriz.png` | Cada historia tiene prueba: `docs/04-PRUEBAS.md` §3 (historia ↔ caso) y §4 (caso ↔ prueba y resultado) |

## Día 6 · Implementación

| # | Evidencia | Archivo | Qué demuestra |
|---|---|---|---|
| E-18 | URL en producción con HTTPS | `e18-produccion.png` | Capturada el 14/12/2026 desde el teléfono: barra con `https://…onrender.com` y la portada de Salón Aurora con sus 5 servicios |
| E-19 | Reserva real desde el celular de Aurora | `e19-cita-real.png` | Cita creada desde el teléfono el 14/12/2026: Peinado el sáb 19 de dic a las 14:00, código **XJ5WCY** y botón «Enviar por WhatsApp» |
| E-20 | Capacitación | — | **No se entrega** por decisión del equipo: la capacitación queda registrada en `docs/MANUAL-DUENA.md` y en los puntos 2 y 6 del acta (E-21) |
| E-21 | Acta de entrega | — | **No se entrega como imagen** por decisión del equipo. El acta completa está en `docs/ACTA-ENTREGA.md` (y su versión para firmar en `docs/para-firmar.html`) |
| E-22 | Retrospectiva | `e22-retro.png` | `docs/05-IMPLEMENTACION.md` §9 lleno |

> **Respaldo de la demo:** `evidencias/demo/` guarda las capturas del producto en el
> orden del guion, la salida **real** de `npm test`, la del ensayo técnico y el
> `git log`. Las capturas de Linear y de Hermes (E-01, E-02, E-03, E-05, E-09, E-10,
> E-11, E-12) solo las puede tomar quien tenga esa sesión abierta; el inventario está
> en `evidencias/demo/README.md`.
>
> **Entrega sin papel:** E-16, E-20 y E-21 no se entregan como imagen (decisión del
> equipo). El checklist ejecutado vive en `docs/CHECKLIST-MANUAL.md` y el acta en
> `docs/ACTA-ENTREGA.md`; `docs/para-firmar.html` queda como documento imprimible si
> se pidiera. Las 19 evidencias restantes están en `evidencias/`.

---

## Reglas para las capturas

1. Que se vea **fecha y hora** (barra de Windows o del navegador).
2. Que se vea **quién** lo hizo (usuario de Linear, terminal, navegador).
3. Nada de capturas recortadas que no dejen ver el contexto.
4. Nombrarlas como se indica: así el profesor las encuentra y tú no las pierdes.

## Respaldo de las evidencias

- Carpeta `evidencias/` en el repositorio (sin datos personales reales).
- Copia en la nube (Drive/OneDrive) por si falla la laptop.
- La demo se hace desde el repositorio, no desde una memoria USB.
