# AGENTS.md — Instrucciones para Hermes en este repositorio

Este archivo lo lee el agente al abrir la carpeta. Define cómo se trabaja aquí.

## Qué es este proyecto

**CitaFácil**, sistema de reservas para el Salón Aurora. Proyecto escolar de 6 días.
El equipo humano actúa como **cliente** y **líder técnico**; tú implementas los tickets.

## Antes de tocar código, lee

1. `docs/00-PROYECTO.md` — alcance y cronograma.
2. `docs/01-ANALISIS.md` — historias y criterios de aceptación.
3. `docs/02-DISENO.md` — arquitectura, modelo de datos, reglas y API.
4. `backlog/BACKLOG.md` — el ticket que te toque.

Si un requisito no está escrito ahí, **pregunta**; no lo inventes.

## Forma de trabajo (obligatoria)

1. **Un ticket a la vez.** El ticket vive en Linear; cita su ID (`CF-07`).
2. **Cuida el cupo de IA.** El plan gratuito da ~20 peticiones por modelo y día. Trabaja en
   pasos pequeños: lee solo los archivos que necesites, no repitas lecturas y no pidas
   confirmaciones que no aporten. Si un ticket es grande, entrega primero lo esencial.
3. Crea una rama: `feature/CF-07-reserva` o `fix/CF-14-traslape`.
4. Implementa **solo** lo que piden los criterios de aceptación.
5. Escribe o ajusta pruebas del caso principal y del caso límite.
6. Corre `npm test` y `npm run build` y **pega la salida** en el ticket.
7. Comenta en Linear: qué hiciste, qué probaste, archivos tocados, dudas.
8. **Nunca hagas merge a `main`.** La revisión y el merge los hace una persona.

## El esqueleto ya existe

- `server/index.ts` arranca Express y sirve `dist/`; agrega ahí las rutas nuevas.
- `server/db.ts` abre `server/data/citafacil.db` con `server/schema.sql`.
- `server/auth.ts` exporta el middleware `requiereAdmin` (`X-Admin-Token`).
- `src/` tiene React + Vite + Tailwind con los tokens del diseño.
- `npm run seed` carga 5 servicios y los ajustes del salón.
- `npm test` corre `tests/*.test.ts` con `tsx --test`.
- **No rehagas el esqueleto** ni cambies de stack.

## Reglas técnicas

- Stack: React + Vite + TypeScript, Express + `node:sqlite`, zod. No cambies de stack.
- **En PowerShell usa `npm.cmd`**, no `npm` (la política de ejecución bloquea `npm.ps1`).
- No agregues dependencias sin pedir permiso.
- Las reglas de negocio se validan en el servidor, dentro de una transacción.
- Fechas y horas en hora local del salón (`America/Mazatlan`), nunca en UTC.
- Textos de interfaz en español, claros y sin tecnicismos.
- Tokens de color de `docs/02-DISENO.md` §7; nada de colores sueltos.
- Sin secretos en el código. `.env` está ignorado por git.
- Sin `console.log` en el código final.
- Accesibilidad: un `<h1>` por página, `label` en cada campo, foco visible.

## Definition of Done

- [ ] Criterios de aceptación cumplidos.
- [ ] Pruebas del caso principal y del límite.
- [ ] `npm test` y `npm run build` en verde (salida pegada).
- [ ] Comentario en Linear con evidencia.
- [ ] Revisión humana pendiente o aprobada.

## Cómo responder

- En español, breve y concreto.
- Cuando termines, resume: qué cambió, cómo se prueba y qué falta.
- Si algo es ambiguo o riesgoso, detente y pregunta antes de decidir.
