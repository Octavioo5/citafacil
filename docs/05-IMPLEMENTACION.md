# 05 · Implementación

> Fase 5. Poner el sistema donde se pueda usar, enseñar a la dueña y cerrar con acta.
> «Implementado» no es «compila»: es que Aurora reservó y atendió una cita real.

---

## 1. Entornos

| Entorno | Dónde | Datos |
|---|---|---|
| Desarrollo | `localhost:5173` + `localhost:3001` | Datos de prueba (`npm run seed`) |
| Producción | URL pública (Render / Railway / VPS) | Datos iniciales + los reales |

## 2. Preparación

```powershell
# 1. Dependencias
npm install

# 2. Variables
copy .env.example .env
#    ADMIN_TOKEN=...        (cadena larga, no "1234")
#    PORT=3001

# 3. Datos iniciales
npm run seed

# 4. Compilar y levantar
npm run build
npm start                 # sirve API + sitio en http://localhost:3001
```

## 3. Despliegue (paso a paso)

1. Crear cuenta en el proveedor (Render permite un servicio web gratis).
2. Conectar el repositorio de GitHub.
3. Configurar:
   - Build: `npm ci && npm run build`
   - Start: `npm start`
   - Variables: `ADMIN_TOKEN`, `NODE_ENV=production`
4. Verificar:
   - La portada carga por HTTPS.
   - `GET /api/servicios` responde.
   - Reservar una cita de prueba funciona.
   - El panel pide token y sin él responde `401`.
5. **Respaldo antes de cargar datos reales:** copiar `citafacil.db`.
6. Cargar los servicios reales de Aurora y desactivar los de prueba.

> **Aviso de persistencia:** en planes gratuitos el disco puede reiniciarse al
> redesplegar. Para el ejercicio se acepta y se documenta; para uso real se pasa a
> PostgreSQL (ver ADR-002).

## 4. Datos iniciales

```sql
Corte        30 min  $250
Peinado      45 min  $300
Uñas         60 min  $350
Facial       60 min  $450
Tinte        90 min  $900
```

Horario: Lun–Sáb 09:00–19:00. Domingo cerrado. Comida 14:00–15:00 (bloqueo repetido).

## 5. Respaldo

| Qué | Cómo | Frecuencia |
|---|---|---|
| Base de datos | Copiar `citafacil.db` a `respaldos/AAAA-MM-DD.db` | Diario |
| Código | `git push` | Cada ticket |
| Configuración | `.env` en gestor de contraseñas, nunca en el repo | Al cambiar |

## 6. Manual de la dueña (1 página)

**Ver mi día**
Entra a «Panel», escribe tu clave. Arriba ves la fecha, cuántas citas hay y cuánto vas a
cobrar. La lista va en orden de hora.

**Cancelar una cita**
Busca la cita, pulsa «Cancelar». El horario se libera solo.

**Marcar que ya atendiste**
Pulsa el check. Si la clienta no llegó, marca «No asistió»: no cuenta como ingreso.

**Bloquear mi comida**
«+ Bloquear», elige 14:00 a 15:00. Ese rango deja de aparecer para las clientas.

**Qué no tocar**
No borres el archivo `citafacil.db` ni cambies los servicios sin avisar. No compartas tu
clave del panel.

## 7. Capacitación (15 minutos, día 6)

| Min | Tema | Práctica |
|---|---|---|
| 3 | Qué es y qué no hace | — |
| 5 | Panel: ver, cancelar, marcar | Aurora cancela una cita de prueba |
| 4 | Bloqueos y servicios | Aurora bloquea su comida |
| 3 | Qué hacer si algo falla | Guardar captura y avisar |

Se cierra con una **cita real creada por Aurora** desde su celular. Esa es la prueba de
que la implementación sirve.

## 8. Acta de entrega

Usar `docs/plantillas/acta-aceptacion.md`. Se firma el día 6 con:

- URL y credenciales entregadas.
- Manual recibido.
- Capacitación realizada.
- Pendientes aceptados (correo automático, pagos, multipersonal).

## 9. Retrospectiva

| Pregunta | Respuesta |
|---|---|
| ¿Qué funcionó? | |
| ¿Qué no funcionó? | |
| ¿Qué haríamos distinto? | |
| ¿Qué se recortó y por qué? | |
| ¿Qué deuda técnica queda? | Token simple, SQLite en plan gratis, sin correo automático |

## 10. Lecciones aprendidas (para la presentación)

1. Un ticket sin criterios de aceptación produce código que «se ve bien» y no sirve.
2. La IA avanza rápido, pero **decide mal si el requisito es ambiguo**; el cliente tiene
   que decir «no» a tiempo.
3. Revisar es más barato que corregir en producción.
4. Documentar el *porqué* de un rechazo vale tanto como el código.
