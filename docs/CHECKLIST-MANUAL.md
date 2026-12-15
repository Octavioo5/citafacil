# Checklist manual de aceptación

> **Quién lo llena:** la dueña del salón (cliente), con su teléfono, y el integrante B
> como observador. Se firma al final. Hasta que esté firmado, CF-13 no se cierra.
>
> **Cuándo:** después de publicar (CF-15), con la dirección real y HTTPS.
>
> **Cómo se califica:** cada caso es ☐ Pasa o ☐ No pasa. Si algo falla, se anota qué
> pasó y se abre un bug; no se marca «pasa» con la promesa de arreglarlo luego.

**Fecha:** ____ / ____ / 2026  
**Ejecutado por:** ______________________________  
**Dispositivo:** ______________________ (modelo y navegador)

---

## CP-17 · Reserva desde el celular

**Pasos**

1. Abrir la dirección del sitio en el navegador del teléfono.
2. Elegir un servicio (por ejemplo, tinte).
3. Elegir una fecha y una hora libre.
4. Escribir nombre, teléfono y aceptar el aviso de privacidad.
5. Pulsar **Confirmar cita**.

**Esperado:** la cita se crea en **menos de 1 minuto**, sin hacer zoom ni scroll
horizontal, y el botón de confirmar se ve aunque el teclado esté abierto. Al final
aparece el código de 6 caracteres y el botón de WhatsApp.

**Resultado:** ☐ Pasa ☐ No pasa  
**Evidencia:** captura de la confirmación con el código  
**Notas:** ______________________________________________________

---

## CP-18 · Panel del día

**Pasos**

1. Abrir el panel en el celular o en la computadora.
2. Escribir la clave de administración.
3. Ver la fecha de hoy.

**Esperado:** las citas aparecen en orden de hora, con nombre, servicio y teléfono.
El total de citas y el ingreso estimado coinciden con lo que se ve en la tabla.

**Resultado:** ☐ Pasa ☐ No pasa  
**Evidencia:** captura de la agenda con el resumen  
**Notas:** ______________________________________________________

---

## CP-19 · Cambio de estado y reporte

**Pasos**

1. Desde el panel, marcar una cita como **Atendida**.
2. Cancelar otra cita y aceptar la confirmación.
3. Bajar al **Reporte del día**.

**Esperado:** la agenda se actualiza, el horario de la cita cancelada vuelve a estar
libre y el reporte cuenta la atendida y la cancelada. El **ingreso cobrado** sube solo
con la atendida; el **estimado** de arriba sigue incluyendo las pendientes.

**Resultado:** ☐ Pasa ☐ No pasa  
**Evidencia:** captura del reporte con tarjetas y tabla por servicio  
**Notas:** ______________________________________________________

---

## CP-20 · Dos pestañas a la vez

**Pasos**

1. Abrir el sitio en dos pestañas del mismo teléfono (o en dos teléfonos).
2. Elegir el mismo día y la misma hora en las dos.
3. Confirmar en la primera pestaña.
4. Confirmar en la segunda.

**Esperado:** la primera cita se crea; la segunda recibe el aviso de que la hora se
acaba de ocupar, con hasta tres horas alternas para elegir. No se crean dos citas a la
misma hora.

**Resultado:** ☐ Pasa ☐ No pasa  
**Evidencia:** captura del aviso con las horas alternas  
**Notas:** ______________________________________________________

---

## Cierre

- [ ] Los cuatro casos pasan.
- [ ] Las capturas quedaron guardadas en `evidencias/` (E-16).
- [ ] No queda ningún bug de severidad alta abierto.

**Aprobado por la clienta**

Nombre: ______________________________  
Firma: ______________________________  
Fecha: ____ / ____ / 2026
