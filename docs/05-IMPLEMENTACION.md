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

# En Render no hace falta: si la base llega vacía, el servidor siembra los
# 5 servicios y los ajustes al arrancar (server/datos-iniciales.ts).

# 4. Compilar y levantar
npm run build
npm start                 # sirve API + sitio en http://localhost:3001
```

## 3. Despliegue (paso a paso)

### 3.1 Opción recomendada: Render

Render da HTTPS y despliegue desde Git sin tarjeta. El plano está en `render.yaml`.

1. **Repositorio en GitHub.** Ya está subido a
   `https://github.com/Octavioo5/citafacil` (`origin`), con `master` y una rama
   `feature/CF-…` por ticket. Para subir cambios: `git push origin master`.
   Si el repo debe ser privado, se conecta la cuenta de GitHub a Render.
2. **Crear el servicio azul.** En Render: *New → Blueprint*, elegir el repo. Render lee
   `render.yaml` y propone: Node 24, `npm ci --include=dev && npm run build`, `npm start`,
   salud en `/api/salud` y una `ADMIN_TOKEN` generada.
   - Se instala con `--include=dev` a propósito: el build necesita `tsc` y `vite`, que
     son dependencias de desarrollo, aunque Render ponga `NODE_ENV=production`.
   - `tsx` (lo que usa `npm start`) está en `dependencies`, no en desarrollo, para que el
     arranque no dependa de nada que se recorte en producción.
   - No se define `NODE_ENV`: la app no lo necesita (sirve `dist/` si existe).
   - `VITE_WHATSAPP_SALON` (`526675773039`) va en el plano porque el `.env` no se sube
     al repo. Es un número público, no un secreto; sin él, el botón de WhatsApp no sale.
3. **Esperar el primer despliegue** y abrir la URL. Publicado el 14/12/2026 en
   **https://citafacil-ojkm.onrender.com** (el nombre puede variar si se recrea el
   servicio). El plan gratuito duerme el servicio tras unos minutos sin uso: la primera
   visita tarda ~30 s en despertar.
4. **Verificar** (ver §3.3).
5. **Entregar la clave.** Copiar `ADMIN_TOKEN` desde *Environment* de Render al gestor
   de contraseñas de la clienta. No se pega en el chat ni en el repositorio.

> **Disco efímero (comprobado el 14/12/2026, dos veces):** al redesplegar **y también
> al despertar tras dormirse**, el archivo `server/data/citafacil.db` se reinicia. El
> servidor vuelve a sembrar los servicios y el horario, pero **se pierden las citas y
> los bloqueos**. Ocurrió de verdad: un `push` a `master` borró la cita `XJ5WCY` y, más
> tarde, sin subir nada, el servicio se durmió y desaparecieron la cita del 19/12, el
> bloqueo del 21/12 y la cita del 22/12 (las tres se habían creado minutos antes). Para
> la demo: crear los datos **durante** la presentación; para uso real se contrata un
> disco persistente o se pasa a PostgreSQL (ADR-008).

### 3.2 Alternativa temporal: túnel HTTPS

Si todavía no hay cuenta de Render, para la demo se puede levantar el sitio en la
computadora y exponerlo con un túnel:

```powershell
npm run build
npm start                                  # en una terminal
cloudflared tunnel --url http://localhost:3001   # en otra
```

Cloudflare devuelve una URL `https://…trycloudflare.com` que funciona **solo mientras
la computadora y el túnel sigan encendidos**. Sirve para enseñar la app y tomar las
capturas E-18/E-19, no como publicación definitiva.

### 3.3 Verificación después de publicar

- [ ] `https://…/api/salud` responde `{ "ok": true }`.
- [ ] `GET /api/servicios` devuelve 5 servicios.
- [ ] La portada carga por HTTPS y el botón de WhatsApp abre el chat.
- [ ] Reservar una cita de prueba funciona y devuelve código.
- [ ] `https://…/#panel` pide la clave; sin clave la API responde `401` y con la clave
      muestra la agenda.
- [ ] La misma cita aparece en la agenda y en el reporte.
- [ ] El certificado HTTPS es válido (candado).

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
| Base de datos | Copiar `server/data/citafacil.db` a `respaldos/AAAA-MM-DD.db` | Diario y antes de cada despliegue |
| Código | `git push` | Cada ticket |
| Configuración | `.env` en gestor de contraseñas, nunca en el repo | Al cambiar |

## 6. Manual de la dueña (1 página)

El manual entregable vive en **`docs/MANUAL-DUENA.md`**: cómo entrar, ver el día, cambiar
estados, bloquear, leer el reporte, lo que ven las clientas, las reglas que el sistema ya
cuida y qué no hacer. Se escribe con las etiquetas reales de los botones («← Día
anterior», «Horarios bloqueados», «Cobrado») para que la dueña reconozca la pantalla.

## 7. Capacitación (15 minutos, día 6)

El guion con casillas está al final de `docs/MANUAL-DUENA.md`. Se hace con **el teléfono
y la clave de la dueña**, y cada bloque se marca cuando **ella** lo hace:

| Min | Tema | Práctica |
|---|---|---|
| 3 | Qué es y qué no hace | — |
| 5 | Panel: ver, cancelar, marcar | Aurora cancela una cita de prueba |
| 4 | Bloqueos y servicios | Aurora bloquea su comida |
| 3 | Qué hacer si algo falla | Guardar captura y avisar |

Se cierra con una **cita real creada por Aurora** desde su celular. Esa es la prueba de
que la implementación sirve (evidencia E-19). La sesión de capacitación no se entrega
como foto (E-20); queda registrada en este documento y en el acta.

## 8. Acta de entrega

El acta llena y lista para firmar está en **`docs/ACTA-ENTREGA.md`** (la plantilla vacía
sigue en `docs/plantillas/acta-aceptacion.md`). Se firma el día 6 con:

- URL y credenciales entregadas.
- Manual recibido.
- Capacitación realizada.
- Pendientes aceptados (correo automático, pagos, varias empleadas y disco temporal del
  plan gratuito, ADR-008).

## 9. Retrospectiva

| Pregunta | Respuesta |
|---|---|
| ¿Qué funcionó? | Tickets pequeños con criterios de aceptación y una rama por ticket: cada merge a `master` entraba con pruebas en verde. Los ADR evitaron volver a discutir lo ya decidido (SQLite, validar el traslape en el servidor, la clave del panel fuera del código). Tener un **código de error por regla** (`HORARIO_OCUPADO`, `DIA_CERRADO`, `MUY_PRONTO`…) hizo que las pruebas y los mensajes dijeran lo mismo. El código de regresión de cada bug (CF-14) dejó el arreglo protegido. |
| ¿Qué no funcionó? | El modelo de IA se quedó sin cupo a media semana (Groq daba 8 000 TPM y Hermes pide ~11 400; con Gemini el tope fue de 250 000 tokens por minuto y la sesión ya llevaba ~90 000). A partir de CF-10 el equipo escribió el código y Hermes quedó para el tablero y la documentación; se anotó en la bitácora sin disfrazarlo. El primer reporte del día olvidó el estado «no asistió» (B-02). El primer guion de la demo tenía cifras viejas (16 pruebas, 18 tareas) hasta que se revisó en CF-17. |
| ¿Qué haríamos distinto? | Calcular el contexto que consume Hermes **antes** de arrancar y dejar `/new` programado cada cierto número de tickets, no cuando la sesión ya no cabe. Escribir la prueba de regresión en el mismo commit que el arreglo, no en un ticket posterior. Leer el guion y la documentación contra el código antes de darlos por cerrados. |
| ¿Qué se recortó y por qué? | **CR-03 (aviso por correo)** se rechazó del MVP: no es el dolor principal —ese es el traslape—, depende de un servicio externo y el tiempo no alcanzaba para hacerlo bien; quedó en el backlog como CF-19. **Varios usuarios de administración** no se hicieron porque hay una sola persona atendiendo (ADR-004). **Pagos en línea** quedaron fuera por decisión de la clienta (el salón cobra en local). |
| ¿Qué deuda técnica queda? | Token único de administración (`X-Admin-Token` en `.env`, sin cuentas por empleada) · SQLite en un plan gratuito con **disco temporal**: al redesplegar se pierden las citas (ADR-008; se pasa a disco persistente o PostgreSQL) · la confirmación por WhatsApp se envía a mano con el botón, no automática · sin aviso de correo al crear o cancelar |

## 10. Lecciones aprendidas (para la presentación)

1. Un ticket sin criterios de aceptación produce código que «se ve bien» y no sirve.
2. La IA avanza rápido, pero **decide mal si el requisito es ambiguo**; el cliente tiene
   que decir «no» a tiempo.
3. Revisar es más barato que corregir en producción.
4. Documentar el *porqué* de un rechazo vale tanto como el código.
