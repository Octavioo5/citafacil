# Plan de 6 días

> Marcar cada casilla. Si un día se cae, se recorta el alcance, **no la evidencia**.

---

## Día 1 · Análisis e instalación

- [ ] Instalar Hermes y comprobar `hermes --version` → captura **E-01**
- [ ] Crear cuenta y espacio en Linear (`docs/GUIA-LINEAR.md`)
- [ ] Conectar Hermes a Linear (`prompts/hermes.md`, prompt 0) → captura **E-02**
- [ ] Crear el proyecto y las 19 tareas (prompt 1) → captura **E-03**
- [ ] Entrevista con el cliente (20 min) → notas **E-04**
- [ ] Aprobar las 9 historias y congelar alcance → **E-05**

**Cierre del día:** tablero con 19 tareas y análisis aprobado.

---

## Día 2 · Diseño

- [ ] Revisar `docs/02-DISENO.md`: modelo, reglas, API
- [ ] Ajustar lo que el cliente no entienda (sin tecnicismos)
- [ ] Wireframes de las 4 pantallas → **E-06**, **E-07**
- [ ] Decidir y firmar las 4 ADRs → **E-08**
- [ ] Definir Definition of Done con la pareja

**Cierre del día:** nada de código sin criterios.

---

## Día 3 · Sprint 1 (que se pueda reservar)

- [x] CF-05 Catálogo (prompt 2 con el ticket)
- [x] CF-06 Disponibilidad
- [x] CF-07 Reservar (el más importante) — API y pantalla, merge `e05fcdc`
- [x] CF-08 Código + WhatsApp — consulta, cancelación y `wa.me`, commit `e2242a8`
- [x] CF-09 Panel del día — `#panel` con clave, agenda y resumen
- [x] CR-01 del cliente: domingos cerrados (CF-18)
- [ ] Revisar cada ticket y mover a Done solo si cumple

**Cierre del día:** una persona externa reserva desde su celular → **E-09**, **E-13**.

---

## Día 4 · Sprint 2 (que la dueña la use)

- [x] CF-09 Agenda del día — hecho el día 3, `#panel` con clave
- [x] CF-10 Estados y cancelar
- [x] CF-11 Bloqueos
- [x] CF-12 Reporte
- [ ] CR-02: mensaje de WhatsApp prellenado
- [ ] Registrar CR-03 rechazado con motivo
- [ ] **Intercambiar roles** (quien era cliente pasa a líder y viceversa)

**Cierre del día:** el cliente cancela y bloquea sin ayuda → **E-10**, **E-11**.

---

## Día 5 · Pruebas

- [x] Escribir y correr CP-01 a CP-16 (prompt 4) → **E-14**
- [ ] Ejecutar CP-17 a CP-20 en celular
- [x] Registrar bugs y corregir B-01…B-03 (prompt 5) → **E-15**
- [x] Llenar matriz de trazabilidad → **E-16**, **E-17**
- [ ] Cero bugs altos abiertos

**Cierre del día:** `npm test` en verde y checklist firmado.

---

## Día 6 · Implementación y demo

- [x] Desplegar → `https://citafacil-ojkm.onrender.com` (hecho el 14/12/2026; falta la captura **E-18**)
- [ ] Cargar datos reales y hacer una cita de prueba
- [x] Manual de una página y acta listas (`docs/MANUAL-DUENA.md`, `docs/ACTA-ENTREGA.md`)
- [ ] Capacitar a la dueña 15 min → **E-20**
- [ ] Firmar acta → **E-21**
- [ ] Ensayar la demo cronometrada (`docs/GUION-DEMO.md`) — ensayo técnico hecho, falta el hablado
- [x] Retrospectiva escrita en `docs/05-IMPLEMENTACION.md` §9 → **E-22** (falta la captura)

**Cierre del día:** demo ensayada y evidencia completa.

---

## Si te atoras

| Situación | Qué hacer |
|---|---|
| Hermes no conecta Linear | Usar el CSV y seguir; la conexión se arregla al final |
| Hermes tarda mucho | Partir el ticket en dos; pedir solo el backend primero |
| Un ticket no pasa revisión | No reescribirlo todo: comentar el criterio exacto que falla |
| Falta tiempo | Recortar CF-11 y CF-12; nunca CF-07 ni las pruebas |
| Se cae el internet en la demo | Capturas **E-09…E-19** y video de 60 s |

## Regla de oro

> Es mejor un producto pequeño **bien documentado y revisado** que uno grande sin
> evidencia. La calificación está en el proceso.
