# 04 · Pruebas

> Fase 4. No se trata de «probar todo», sino de probar **lo que puede costar dinero**:
> que se encimen citas, que se agende fuera de horario o que se pierda una reserva.

---

## 1. Estrategia

| Nivel | Qué cubre | Herramienta | Cuándo |
|---|---|---|---|
| Unitario | Reglas de negocio puras (cabe, traslape, rejilla) | `node:test` | Cada ticket |
| Integración | API contra una base temporal | `node:test` + `supertest` | Cada ticket |
| Manual / aceptación | Flujo real en el navegador y en celular | Checklist | Antes de «Done» |
| Regresión | Los 8 casos críticos otra vez | `npm test` + checklist | Antes de la demo |

## 2. Casos de prueba

### Reglas (automáticos)

| ID | Caso | Entrada | Esperado |
|---|---|---|---|
| CP-01 | Cita normal | 10:00 + 30 min, libre | 201 y código |
| CP-02 | Traslape exacto | 10:00 existente; 10:00 nuevo | 409 `HORARIO_OCUPADO` |
| CP-03 | Traslape parcial al inicio | 10:00–10:30 existente; nueva 09:30 + 60 min | 409 |
| CP-04 | Traslape parcial al final | 10:00 + 90 min; nueva 11:00 + 30 min | 409 |
| CP-05 | Cita contenida | 10:00 + 90 min; nueva 10:30 + 30 min | 409 |
| CP-06 | Cita que contiene | 10:15–10:45; nuevo 10:00–11:00 | 409 |
| CP-07 | Contiguas (no se enciman) | 10:00–11:00; nuevo 11:00–11:30 | 201 |
| CP-08 | Se sale del cierre | 18:30 + 90 min | 400 `FUERA_DE_HORARIO` |
| CP-09 | Domingo | 2026-12-20 (domingo) | 400 `DIA_CERRADO` |
| CP-10 | Pasado | ayer | 400 `FECHA_INVALIDA` |
| CP-11 | Anticipación mínima | hoy + 30 min | 400 `MUY_PRONTO` |
| CP-12 | Bloqueo | bloqueo 14:00–15:00; nuevo 14:30 | 409 |
| CP-13 | Cancelada libera | cancelar 10:00; nuevo 10:00 | 201 |
| CP-14 | Teléfono inválido | 9 dígitos | 400 `TELEFONO_INVALIDO` |
| CP-15 | Código inexistente | `ZZZZZZ` | 404 sin datos |
| CP-16 | Admin sin token | sin cabecera | 401 |

### Flujo manual

| ID | Caso | Pasos | Esperado |
|---|---|---|---|
| CP-17 | Reserva en celular | Abrir en 360 px, elegir tinte, día, hora, reservar | ≤ 1 min, sin scroll horizontal |
| CP-18 | Panel del día | Entrar a admin, ver hoy | Citas en orden, total e ingreso correctos |
| CP-19 | Cambio de estado | Marcar atendida y cancelar | Se refleja en agenda y reporte |
| CP-20 | Dos pestañas a la vez | Reservar la misma hora en dos pestañas | La segunda recibe aviso y horas alternas |

## 3. Matriz de trazabilidad

| Historia | Casos |
|---|---|
| US-01 Catálogo | CP-17 (manual) · además `tests/servicios.test.ts` |
| US-02 Disponibilidad | CP-08, CP-09, CP-10, CP-11, CP-12 |
| US-03 Reservar | CP-01…CP-07, CP-14, CP-20 |
| US-04 Consultar/cancelar | CP-13, CP-15 |
| US-05 Agenda | CP-16, CP-18 |
| US-06 Estado | CP-19 |
| US-07 Bloqueos | CP-12 |
| US-08 Reporte | CP-18, CP-19 |

## 4. Resultados de la ejecución

**Automática — 14/12/2026.** `npm test`: 72 casos en total. Las dos pruebas que dependen
del reloj (la *h* de disponibilidad y la 12 de citas, ambas de la regla de las 2 horas) se
omiten cuando la hora no permite comprobar el caso: «pass 71, skipped 1» por la mañana y
«pass 70, skipped 2» después de las 17:00. **No es un fallo.** La regla queda cubierta
siempre por la prueba *l*, que usa valores fijos. Los 16 CP tienen prueba que los cubre:

| Caso | Dónde vive | Resultado |
|---|---|---|
| CP-01 | `tests/citas.test.ts` 1 | ✅ |
| CP-02 | `tests/citas.test.ts` 3 | ✅ |
| CP-03 | `tests/citas.test.ts` 2 | ✅ |
| CP-04 | `tests/citas.test.ts` 11 | ✅ |
| CP-05 | `tests/citas.test.ts` 14 | ✅ |
| CP-06 | `tests/citas.test.ts` 2 | ✅ |
| CP-07 | `tests/citas.test.ts` 2 | ✅ |
| CP-08 | `tests/citas.test.ts` 8 | ✅ |
| CP-09 | `tests/citas.test.ts` 6 | ✅ |
| CP-10 | `tests/citas.test.ts` 10 | ✅ |
| CP-11 | `tests/disponibilidad.test.ts` l (valores fijos) y `citas.test.ts` 12 (se omite si el reloj no lo permite) | ✅ |
| CP-12 | `tests/citas.test.ts` 15 y `admin-bloqueos.test.ts` 7 | ✅ |
| CP-13 | `tests/citas.test.ts` 7 | ✅ |
| CP-14 | `tests/citas.test.ts` 4 | ✅ |
| CP-15 | `tests/citas-codigo.test.ts` 2 | ✅ |
| CP-16 | `tests/admin-citas.test.ts` 1 | ✅ |

**Manual — pendiente de firma.** Los cuatro casos de flujo (CP-17 a CP-20) se ejecutan
en el teléfono de la dueña con `docs/CHECKLIST-MANUAL.md`. CF-13 no se cierra hasta que
ese checklist esté firmado.

## 5. Registro de bugs

| ID | Día | Descripción | Severidad | Ticket | Estado | Cómo se verificó |
|---|---|---|---|---|---|---|
| B-01 | 5 | Un tinte de 90 min a las 10:00 no bloquea las 11:00 (solo compara la hora de inicio) | Alta | CF-14 | **Cerrado** | Prueba 11 de `tests/citas.test.ts`: 90 min a las 10:00 → 30 min a las 11:00 da 409 `HORARIO_OCUPADO`. Causa: comparaba la hora de inicio; ahora compara intervalos |
| B-02 | 5 | El reporte no contaba «no asistió» | Media | CF-14 | **Cerrado** | Prueba 4 de `tests/admin-reporte.test.ts`: un día con 2 atendidas, 1 cancelada y 1 «no asistió» cuenta las cuatro y solo cobra las atendidas |
| B-03 | 5 | En celular el botón de confirmar quedaba debajo del teclado | Baja | CF-14 | **Cerrado** | Vista de 390 px con alto útil de 420 px: el botón queda fijo abajo (`e15-bug-antes.jpg` / `e15-bug-despues.jpg`). Queda la comprobación en teléfono real (CP-17) |

> B-01 es el bug estrella de la demo: nació de una prueba, no de una corazonada, y su
> corrección se puede mostrar en vivo.

## 6. Criterios de salida

- [x] CP-01 a CP-16 en verde con `npm test`.
- [ ] CP-17 a CP-20 ejecutados y firmados por el cliente.
- [x] Cero bugs de severidad Alta abiertos.
- [ ] El cliente aceptó las 8 historias Must.
