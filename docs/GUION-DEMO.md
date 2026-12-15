# Guion de la demo (8–10 minutos)

> Se presenta **desde el producto, el tablero y el repositorio**, no desde diapositivas.
> La historia: **una clienta pidió, la IA hizo, el equipo revisó, el cliente aceptó o
> corrigió.** Nada de «miren qué bonito»: miren **cómo se trabajó**.

**Quién habla:** Integrante A = clienta/dueña (Aurora). Integrante B = líder técnico.
Los dos se intercambian en el Sprint 2, así que ambos pueden defender cualquier bloque.

| Bloque | Minutos | Quién |
|---|---|---|
| 1. El problema | 0:00–0:45 | A |
| 2. Cómo trabajamos | 0:45–1:50 | B |
| 3. Fase 1 · Análisis | 1:50–3:00 | A |
| 4. Fase 2 · Diseño | 3:00–4:05 | B |
| 5. Fase 3 · Desarrollo y revisión | 4:05–5:55 | B (A interrumpe como clienta) |
| 6. Fase 4 · Pruebas | 5:55–6:50 | B |
| 7. Fase 5 · Implementación | 6:50–7:40 | A |
| 8. Producto en vivo | 7:40–9:10 | A en su celular, B en el panel |
| 9. Cierre | 9:10–9:40 | Ambos |

---

## 1. El problema — 0:00–0:45 · habla A

> «Soy Aurora, tengo un salón en Culiacán. Agendo por WhatsApp y se me enciman las citas.
> Pierdo clientas y quedo mal. Necesito que mis clientas reserven solas y ver mi día sin
> abrir cinco chats.»

**En pantalla:** `docs/01-ANALISIS.md` §1, el dolor principal en sus palabras (E-04).

**Lo que se califica:** el problema está en palabras de la clienta, no del equipo.

## 2. Cómo trabajamos — 0:45–1:50 · habla B

1. Abrir el **tablero de Linear** (E-03): proyecto, ciclos, **19 tickets** CF-01…CF-19,
   etiquetas por fase.
2. Mostrar que **Hermes está conectado** a Linear (E-02).
3. Decir el flujo, en una frase: **ticket → rama → revisión humana → merge → done.**
4. Frase clave: «Nosotros no escribimos el código: escribimos el ticket, revisamos y
   decidimos. La IA escribe; el criterio es nuestro.»

**Si falla el internet:** captura del tablero y de la conexión en `evidencias/demo/`.

## 3. Fase 1 · Análisis — 1:50–3:00 · habla A

**En pantalla:** `docs/01-ANALISIS.md`.

- 10 preguntas con fecha y hora (E-04).
- **9 historias**, 6 obligatorias (Must), 2 deberían (Should) y 1 podría (Could).
  Cada una con criterios de aceptación en Linear (E-05).
- **Una decisión de la clienta que cambió el plan:** «los domingos no abro» → CR-01,
  entra al sprint. Y «avísame por correo» → CR-03, **se rechaza** del MVP (bloque 7).

## 4. Fase 2 · Diseño — 3:00–4:05 · habla B

**En pantalla:** `docs/02-DISENO.md` y `server/schema.sql`.

- Modelo de datos: `servicios`, `citas`, `bloqueos`, `ajustes` (E-06).
- El contrato de la API con **códigos de error** (`HORARIO_OCUPADO`, `DIA_CERRADO`…), no
  mensajes sueltos.
- **Dos decisiones con consecuencia** (ADR):
  - **ADR-002:** SQLite porque hay una sucursal y una persona; respaldar = copiar un
    archivo.
  - **ADR-003:** el traslape se valida **en el servidor**, dentro de una transacción,
    porque dos pestañas pueden reservar la misma hora.
- Wireframes antes de programar (E-07).

## 5. Fase 3 · Desarrollo y la revisión que encontró el bug — 4:05–5:55 · habla B

Este es el bloque que se califica. **Sin editar.**

1. Abrir el ticket **CF-07** en Linear y mostrar el prompt que se le dio a Hermes (E-09).
2. Mostrar la rama y los commits del ticket (E-12).
3. Mostrar **la revisión del líder**: el primer código comparaba solo la hora de inicio,
   así que una cita de 90 min a las 10:00 no bloqueaba las 11:00. Comentario y
   devolución (E-10).
4. Mostrar la corrección por intervalos y la prueba de regresión:
   `tests/citas.test.ts` prueba 11 → `409 HORARIO_OCUPADO`.

**Frase clave:** «La IA entregó algo que *parecía* correcto. La revisión lo detuvo antes
de producción.»

**Cambio pedido por la clienta (CR-01, domingos):** A dice «los domingos no abro»; B
muestra que la disponibilidad ya lo cerraba y que CF-18 lo dejó con código propio
(`DIA_CERRADO`) y prueba.

## 6. Fase 4 · Pruebas — 5:55–6:50 · habla B

1. Correr **`npm test`** en vivo (≤ 10 s): mostrar el resumen.
   **72 casos: 70 pasan y 2 se omiten por la hora** (las de la regla de 2 h; no son
   fallos, y hay una prueba con valores fijos que siempre corre).
2. Enseñar **un caso concreto**, no el número: CP-05, una cita de 30 min dentro de una de
   90 → 409.
3. Enseñar el **registro de bugs**: B-01 (traslape), B-02 (reporte sin «no asistió»),
   B-03 (botón bajo el teclado en celular, con la captura antes/después) y la decisión de
   CF-14: si el bug ya no se reproduce, se deja la **prueba de regresión** y se documenta
   la causa; no se finge una corrección.
4. Checklist manual CP-17…CP-20 (`docs/CHECKLIST-MANUAL.md`), firmado por la clienta.

## 7. Fase 5 · Implementación y el cambio rechazado — 6:50–7:40 · habla A

1. La URL publicada con **HTTPS** (E-18) y la cita que creó Aurora (E-19).
2. Manual de **una página** (`docs/MANUAL-DUENA.md`) y la **capacitación de 15 min**.
3. Acta (`docs/ACTA-ENTREGA.md`).
4. **CR-03, el cambio rechazado:** «avísame por correo». Se rechazó por tres razones
   concretas: no es el dolor principal (el traslape sí), depende de un servicio externo
   de correo y el tiempo no alcanzaba para hacerlo bien. Queda en el backlog como CF-19.
   **Y se dice en voz alta: rechazar también es decidir.**

## 8. Producto en vivo — 7:40–9:10 · A en su celular, B en el panel

**Preparado antes:** servidor despierto, una pestaña en el sitio y otra en `#panel`.
Datos de demostración creíbles, nunca «Prueba 1».

| # | Qué hace A | Qué se ve |
|---|---|---|
| 1 | Elige servicio, día y hora | Las horas libres; el domingo aparece cerrado |
| 2 | Escribe nombre y teléfono, acepta el aviso y confirma | **Código de 6 caracteres** y botón de WhatsApp |
| 3 | Intenta reservar **la misma hora** en otra pestaña | Aviso de hora ocupada y **3 horas alternas** |
| 4 | Consulta su cita con el código | Estado y opción de cancelar |
| 5 | B abre el panel | Agenda del día con total, atendidas y estimado |
| 6 | B marca **atendida** y cancela otra | El cobrado sube solo con la atendida |
| 7 | B bloquea su comida 14:00–15:00 | La hora **desaparece** de la disponibilidad |
| 8 | B baja al **Reporte del día** | Citas, atendidas, canceladas, no asistió y cobrado |

**Tiempo real medido:** los 8 pasos, por la API, tardan **137 ms** en total (ensayo
técnico del 14/12/2026). El tiempo del bloque se va en explicar, no en esperar.

**Si falla el internet:** `evidencias/demo/` con las capturas en este mismo orden.

## 9. Cierre — 9:10–9:40 · ambos

- Las **5 fases** están documentadas y con evidencia (tabla de `docs/EVIDENCIAS.md`).
- **19 tickets**, **72 pruebas**, **3 bugs** encontrados y cerrados con prueba de
  regresión, **1 cambio aceptado** (CR-01) y **1 rechazado con argumento** (CR-03).
- Frase final: «Lo que aprendimos: la IA avanza rápido, pero decide mal si el requisito
  es ambiguo. El trabajo del equipo es el criterio, la revisión y el no.»

---

## Preguntas que probablemente harán

| Pregunta | Respuesta corta |
|---|---|
| ¿Qué hizo exactamente la IA? | Todo el código de los tickets. El equipo hizo el análisis, los criterios, la revisión, las pruebas y las decisiones |
| ¿Y si la IA se equivoca? | Se detecta en revisión o en pruebas, se abre bug, se corrige y se deja prueba de regresión (B-01, B-02, B-03) |
| ¿Por qué rechazaron una función? | No era el dolor principal, dependía de un tercero y no había tiempo para hacerla bien; quedó en el backlog |
| ¿Cómo saben que no se enciman? | Se valida en el servidor dentro de una transacción; CP-02 a CP-05 y CP-20 lo prueban, con dos pestañas a la vez |
| ¿Qué harían con más tiempo? | Correo automático, pagos en línea y varias empleadas con su cuenta (backlog) |
| ¿Qué deuda técnica queda? | Token único de administración, SQLite en un plan con disco temporal y WhatsApp manual (ADR-004, ADR-008) |

## Antes de presentar

- [ ] `npm test` y `npm run build` en verde.
- [ ] Servidor despierto (entrar 2 minutos antes; el plan gratuito tarda ~30 s en
      despertar).
- [ ] **Si la demo es en producción, crear la cita durante la demo, no antes.** El plan
      gratuito de Render borra la base al dormirse el servicio (comprobado el
      14/12/2026), así que una cita «preparada» puede desaparecer. En local no pasa.
- [ ] Base con datos creíbles; borrar todo lo que diga «Prueba» o «Ensayo».
- [ ] Cerrar pestañas personales, notificaciones y el correo.
- [ ] Tener `evidencias/demo/` abierto en otra ventana.
- [ ] Ensayo hablado cronometrado, **máximo 10 min** (registro abajo).

## Registro de ensayos

| # | Fecha | Tipo | Quién | Duración | Qué se pasó de tiempo | Ajuste |
|---|---|---|---|---|---|---|
| 1 | 2026-12-14 | Técnico (11 pasos del bloque 8 y sus respuestas) | Equipo | 137 ms de API; ~1 min de revisión | Nada: todos los pasos responden | El guion se apoya en este orden |
| 2 | ____ | Hablado, cronometrado | A y B | ____ | ____ | ____ |

**Ensayo 1 (detalle real):** catálogo 87 ms · horas 6 ms · reservar 13 ms · misma hora
5 ms (409 con 3 alternas) · consultar 2 ms · agenda 2 ms · panel sin clave 2 ms (401) ·
atendida 8 ms · bloquear 7 ms · hora bloqueada fuera 3 ms · reporte 2 ms.
**Total 137 ms.** Todo correcto y la base queda limpia (el script borra lo que creó).

Se puede repetir antes de cada ensayo con `npx tsx scripts/ensayo-demo.ts`, con el
servidor levantado y `ADMIN_TOKEN` en el entorno.

> **Pendiente honesto:** el ensayo hablado lo hacen las personas. Aquí solo se comprobó
> que cada paso del guion funciona y cuánto tarda de verdad.
