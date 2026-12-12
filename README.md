# CitaFácil — reservas para Salón Aurora

Proyecto escolar de desarrollo de software en parejas. El producto es un sistema de
reservas de citas para un salón de belleza. La calificación se centra en **cómo se
lleva el proyecto**, no en lo original de la idea.

**Regla del juego:** el código lo escribe un agente de IA (**Hermes Agent**), conectado
a **Linear**; las dos personas del equipo actúan como **cliente y líder técnico**, piden
cambios, revisan y aceptan o rechazan.

---

## El equipo

| Rol | Quién | Qué hace |
|---|---|---|
| Cliente (Aurora, dueña del salón) | Integrante A | Pide funciones, prioriza, prueba y acepta o pide cambios |
| Líder técnico / QA | Integrante B | Escribe tickets, revisa el trabajo de Hermes, define pruebas y despliega |
| Desarrollador | **Hermes Agent** | Implementa los tickets, corrige bugs y documenta lo que hizo |

Los roles **se intercambian en el segundo sprint**, para que ambos ejerzan de cliente y
de líder. Se anota en `docs/03-DESARROLLO.md`.

---

## Las 5 fases y su documento

| Fase | Documento | Entregable |
|---|---|---|
| 1. Análisis | `docs/01-ANALISIS.md` | Entrevista, requisitos, historias con criterios de aceptación |
| 2. Diseño | `docs/02-DISENO.md` | Arquitectura, modelo de datos, API, wireframes, ADRs |
| 3. Desarrollo | `docs/03-DESARROLLO.md` | Sprints, flujo con Hermes, bitácora de revisión |
| 4. Pruebas | `docs/04-PRUEBAS.md` | Plan, casos, matriz de trazabilidad, bugs |
| 5. Implementación | `docs/05-IMPLEMENTACION.md` | Despliegue, manual, capacitación, acta de entrega |

Documentos de apoyo:

- `docs/EVIDENCIAS.md` — qué captura tomar en cada fase (la evidencia es lo que se califica).
- `docs/GUION-DEMO.md` — guion de la presentación de 8–10 minutos.
- `docs/plantillas/` — solicitud de cambio, revisión de código y acta de aceptación.
- `prompts/hermes.md` — los prompts exactos para dirigir a Hermes.
- `backlog/BACKLOG.md` — las 18 tareas del proyecto con criterios de aceptación.

---

## Herramientas

- **Gestión:** Linear (proyecto «CitaFácil», ciclos Sprint 1 y Sprint 2).
- **Agente:** Hermes Agent (Nous Research) conectado a Linear.
- **Código:** React + Vite + TypeScript (frontend), Express + `node:sqlite` (backend),
  un solo repositorio.
- **Control de versiones:** Git, una rama por ticket.

## Arranque rápido (cuando el código exista)

```powershell
npm install
npm run dev        # frontend en http://localhost:5173
npm run server     # API en http://localhost:3001
npm test           # pruebas automáticas
npm run build      # compila el sitio a dist/
```

## Estado

- [x] Día 1 — Hermes instalado y con modelo; Linear conectado; 19 tareas creadas por el agente
- [ ] Día 1 — Entrevista y aprobación de historias
- [ ] Día 2 — Diseño
- [ ] Día 3 — Sprint 1
- [ ] Día 4 — Sprint 2
- [ ] Día 5 — Pruebas y correcciones
- [ ] Día 6 — Despliegue, demo y entrega
