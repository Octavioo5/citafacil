# Respaldo para la demo

> Si falla el internet o el servicio está dormido, la demo se da con esto, **en este
> orden**. No es decoración: es el plan B.

## 1. Capturas del producto (existen)

Están en `evidencias/` y se abren de ahí, sin internet:

| Orden | Archivo | Qué muestra |
|---|---|---|
| 1 | `../e13-catalogo.png` | Los 5 servicios con duración y precio |
| 2 | `../e13-reserva.jpg` | Rejilla de horas disponibles del día |
| 3 | `../e13-confirmacion.jpg` | Código de 6 caracteres y botón de WhatsApp |
| 4 | `../e13-consulta.jpg` | Consulta de la cita por código |
| 5 | `../e13-panel.jpg` | Agenda del día con total y estimado |
| 6 | `../e13-panel-estados.jpg` | Cambio de estado y confirmación de cancelación |
| 7 | `../e13-panel-bloqueos.jpg` | Horarios bloqueados con su motivo |
| 8 | `../e13-panel-reporte.jpg` | Reporte del día con el cobrado |
| 9 | `../e15-bug-antes.jpg` y `../e15-bug-despues.jpg` | El bug del botón en celular, antes y después |

## 2. Pruebas y repositorio (texto real, sin editar)

| Archivo | Qué es |
|---|---|
| `respaldo-ensayo.txt` | Salida real del ensayo técnico: los 11 pasos del guion, su tiempo y su resultado |
| `respaldo-tests.txt` | Salida real de `npm test`: 72 casos, 70 pasan, 2 omitidas por la hora |
| `respaldo-git.txt` | `git log --oneline --graph --all`: ramas y commits, uno por ticket |

## 3. Lo que todavía no está aquí

Estas capturas son **de la interfaz de Linear y del chat de Hermes**, y solo las puede
tomar quien tenga la sesión abierta:

| Evidencia | Qué debe mostrar | Quién |
|---|---|---|
| E-01 | `hermes --version` y un chat respondiendo | Integrante B |
| E-02 | «connect Linear» y la confirmación | Integrante B |
| E-03 | Tablero con los 19 tickets | Integrante B |
| E-05 | Historias con criterios de aceptación | Integrante A |
| E-09 | Ticket con el prompt y la respuesta de Hermes | Integrante B |
| E-10 | Comentario de revisión del líder | Integrante B |
| E-11 | Solicitud de cambio CR-01 | Integrante A |
| E-12 | Rama y commits del ticket en Linear/GitHub | Integrante B |

**Mientras no existan:** en la demo se enseña `respaldo-git.txt` para el bloque de
commits y el tablero de Linear en vivo. Si tampoco hay internet, se dice con
honestidad: «estas capturas las tenemos pendientes»; no se improvisa una captura falsa.

## 4. Antes de presentar

1. Abrir esta carpeta en una ventana aparte.
2. Comprobar que `respaldo-tests.txt` y `respaldo-ensayo.txt` se leen bien.
3. Tener el servidor despierto y una cita de demostración ya creada.
4. Repetir el ensayo técnico si cambió el código:
   `npx tsx scripts/ensayo-demo.ts` (con el servidor levantado y `ADMIN_TOKEN` en el entorno).
