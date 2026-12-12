# 00 · Ficha del proyecto

**Nombre:** CitaFácil
**Cliente:** Salón Aurora (negocio ficticio para el ejercicio; dueña: Aurora Núñez)
**Equipo:** 2 personas + 1 agente de IA (Hermes)
**Duración:** 6 días de trabajo (plan comprimido)
**Herramienta de gestión:** Linear
**Repositorio:** este mismo

---

## 1. Problema

El salón agenda por WhatsApp y en un cuaderno. Pasa que:

- Dos clientas quedan a la misma hora porque nadie ve la agenda completa.
- Se agendan citas que no caben antes del cierre (un tinte de 90 min a las 18:30).
- La dueña no sabe cuántas citas tiene mañana sin revisar el chat.
- Se pierden citas porque no hay confirmación ni recordatorio.

## 2. Solución

Una página web donde la clienta ve los servicios, elige día y hora disponibles y reserva
en menos de un minuto; y un panel donde la dueña ve la agenda del día, cancela, marca
citas atendidas y bloquea horarios.

## 3. Alcance

### Dentro del MVP

1. Catálogo de servicios (nombre, duración, precio).
2. Disponibilidad real por día (rejilla de 30 min, horario del salón).
3. Reserva con nombre y teléfono, sin traslapes.
4. Código de cita para consultar y cancelar.
5. Panel de la dueña con la agenda del día.
6. Marcar atendida / cancelar.
7. Bloqueo de horarios (comida, descanso).
8. Reporte simple: citas de hoy, atendidas, canceladas, ingreso estimado.

### Fuera del MVP (se documenta y se rechaza con argumento)

- Pagos en línea (el salón cobra en el local).
- Cuentas de clienta con contraseña (basta el código de cita).
- Recordatorios automáticos por SMS/correo.
- Varias sucursales y varios empleados.
- Aplicación móvil nativa.

## 4. Criterios de éxito

| Criterio | Meta |
|---|---|
| Reservar una cita | ≤ 1 minuto, en el celular |
| Traslapes posibles | 0 |
| Citas que se salen del horario | 0 |
| La dueña ve su agenda del día | 1 clic desde el inicio |
| Pruebas automáticas de reglas de negocio | ≥ 12 casos, todos en verde |
| Tiempo de carga en móvil | < 3 s en red normal |

## 5. Cronograma (plan de 6 días)

| Día | Fase | Qué se hace | Evidencia |
|---|---|---|---|
| 1 | Análisis | Instalar Hermes, crear Linear, entrevista, historias | Captura del tablero y del documento de análisis |
| 2 | Diseño | Modelo de datos, API, wireframes, ADRs | Diagramas y wireframes |
| 3 | Desarrollo | Sprint 1: catálogo, disponibilidad, reserva | Tickets movidos a «Done» con comentario de Hermes |
| 4 | Desarrollo | Sprint 2: panel, cancelar, bloqueos, reporte | Captura de la revisión y del cambio solicitado |
| 5 | Pruebas | Casos, ejecución, bugs, corrección | Tabla de resultados y bug cerrado |
| 6 | Implementación | Despliegue, manual, capacitación, demo | URL, acta firmada, guion |

> Si la fecha de entrega es antes, se recorta el Sprint 2 a panel + cancelar y se avisa
> en la retrospectiva. Lo que **no** se recorta es la evidencia de las 5 fases.

## 6. Reglas de trabajo del equipo

1. Ningún ticket entra a desarrollo sin criterios de aceptación.
2. Hermes no toca `main`: trabaja en una rama por ticket.
3. Todo ticket pasa por revisión humana antes de «Done».
4. Si el cliente pide un cambio, se registra como solicitud de cambio y se decide:
   entra al sprint, pasa al backlog o se rechaza con motivo.
5. Cada día se anota en la bitácora qué se hizo y qué se aprendió.

## 7. Riesgos

| Riesgo | Prob. | Impacto | Mitigación |
|---|---|---|---|
| Hermes tarda o se equivoca | Media | Alto | Tickets pequeños (≤ 1 día), revisión inmediata, alcance recortable |
| Falta de tiempo | Alta | Alto | MVP congelado el día 2; lo demás al backlog |
| La IA inventa requisitos | Media | Medio | El cliente valida cada historia antes de codificar |
| Pérdida de trabajo | Baja | Alto | Git + push diario + respaldo del `.db` |
