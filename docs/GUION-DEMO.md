# Guion de la demo (8–10 minutos)

> Se presenta desde el repositorio y el tablero, no desde diapositivas. La historia que
> se cuenta es: **un cliente pidió, la IA hizo, el equipo revisó, se aceptó o se corrigió.**

---

## 0:00–1:00 · El problema (cliente)

> «Soy Aurora, tengo un salón. Agenda por WhatsApp y se me enciman las citas. Pierdo
> clientas y quedo mal. Necesito que mis clientas reserven solas y ver mi día.»

Mostrar el mensaje/nota de la entrevista (`docs/01-ANALISIS.md`, E-04).

## 1:00–2:30 · Cómo trabajamos

- Mostrar el **tablero de Linear** (E-03): proyecto, ciclos, 18 tareas, etiquetas por fase.
- Mostrar que **Hermes está conectado** (E-02) y el flujo: ticket → rama → revisión → done.
- Frase clave: «Nosotros no escribimos el código; escribimos el ticket, revisamos y
  decidimos».

## 2:30–4:30 · Fase 1 y 2 en 2 minutos

- Entrevista → 9 historias con criterios (E-05).
- Modelo de datos y API (E-06).
- Wireframes (E-07).
- Una decisión: por qué SQLite y por qué validar en el servidor (ADR-002/003).

## 4:30–6:30 · La IA trabajando (en vivo, sin editar)

1. Abrir el ticket **CF-07** en Linear.
2. Mostrar el prompt y la respuesta de Hermes (E-09).
3. Mostrar el commit en la rama (E-12).
4. **Revisión:** el líder encontró que solo comparaba la hora de inicio. Mostrar el
   comentario (E-10) y la solicitud de corrección.

> Si no hay internet: video de 60 s grabado antes o capturas en orden.

## 6:30–7:30 · El cambio del cliente

- Mostrar **CR-01**: «los domingos no abro».
- Mostrar que se decidió **entra al sprint** y cómo cambió el código.
- Mostrar **CR-03**: «avísame por correo». Se **rechazó del MVP** y se mandó al backlog.
  Explicar el motivo: tiempo, dependencia externa, no es lo que más duele.

**Esto es lo que se califica:** el cliente decide con argumento, no la IA.

## 7:30–9:00 · Producto funcionando

1. Reservar una cita en el celular: servicio, día, hora, nombre, teléfono. ≤ 1 min.
2. Mostrar el código y el enlace de WhatsApp.
3. Intentar reservar la misma hora → aviso y horas alternas (CP-02/CP-20).
4. Panel de la dueña: agenda del día, marcar atendida, cancelar.
5. Bloquear la comida y ver que desaparece de la disponibilidad.

## 9:00–10:00 · Pruebas y cierre

- `npm test`: 16 casos en verde (E-14).
- Bug B-01: se encontró probando, se corrigió y se volvió a probar (E-15).
- URL en producción (E-18) y cita creada por Aurora (E-19).
- Cerrar con: «las 5 fases están documentadas y con evidencia; el acta está firmada».

---

## Preguntas que probablemente harán

| Pregunta | Respuesta corta |
|---|---|
| ¿Qué hizo exactamente la IA? | Todo el código de los tickets; nosotros el análisis, los criterios, la revisión y las pruebas |
| ¿Y si la IA se equivoca? | Se detecta en revisión o en pruebas, se abre bug, se corrige y se vuelve a probar (B-01) |
| ¿Por qué rechazaron una función? | Porque el cliente priorizó evitar traslapes sobre el correo, y el tiempo no alcanzaba para ambos |
| ¿Qué harían con más tiempo? | Cuentas de empleadas, pagos y recordatorios automáticos (backlog) |
| ¿Cómo saben que no se enciman? | Se valida en el servidor dentro de una transacción; 16 pruebas automáticas lo cubren |

## Antes de presentar

- [ ] `npm test` y `npm run build` en verde.
- [ ] Base con datos creíbles (no «Prueba 1»).
- [ ] Cerrar pestañas personales y notificaciones.
- [ ] Tener las capturas listas por si falla el internet.
- [ ] Ensayar una vez cronometrado (máximo 10 min).
