# 02 · Diseño

> Fase 2. Traduce el análisis en decisiones técnicas antes de codificar. Cada decisión
> importante queda como ADR (registro corto de decisión).

---

## 1. Arquitectura

```
┌──────────────────────────────┐
│  Navegador (celular/escritorio)│
│  React + Vite + Tailwind      │
└──────────────┬───────────────┘
               │ fetch /api/*
┌──────────────▼───────────────┐
│  Express (Node 26)            │
│  ├─ validación con zod        │
│  ├─ reglas de negocio         │
│  └─ capa de datos             │
└──────────────┬───────────────┘
               │ node:sqlite (sin dependencias nativas)
┌──────────────▼───────────────┐
│  citafacil.db                 │
│  servicios · citas · bloqueos │
│  ajustes                      │
└──────────────────────────────┘
```

Un solo repositorio y **un solo servicio en producción**: Express sirve la API y el
sitio ya compilado (`dist/`). Menos piezas, menos fallas el día de la demo.

## 2. Stack y por qué

| Pieza | Elección | Motivo |
|---|---|---|
| Frontend | React 19 + Vite + TypeScript | Ya lo dominamos; arranque rápido |
| Estilos | Tailwind con tokens | Consistencia y velocidad |
| Backend | Express 5 | Simple, conocido, sin magia |
| Base de datos | SQLite vía `node:sqlite` | Incluido en Node 26, sin compilar nada en Windows |
| Validación | zod | Un solo esquema para formulario y API |
| Pruebas | `node:test` + `supertest` | Sin framework extra |

## 3. Modelo de datos

```sql
servicios(
  id INTEGER PK,
  slug TEXT UNIQUE,
  nombre TEXT,
  duracion_min INTEGER,   -- 30, 45, 60, 90
  precio INTEGER,         -- pesos, entero
  activo INTEGER DEFAULT 1,
  orden INTEGER DEFAULT 0
)

citas(
  id INTEGER PK,
  codigo TEXT UNIQUE,     -- 6 caracteres, sin ambiguos (sin O/0, I/1)
  servicio_id INTEGER FK,
  fecha TEXT,             -- YYYY-MM-DD (hora local del salón)
  hora TEXT,              -- HH:MM inicio
  duracion_min INTEGER,   -- copia del servicio al momento de reservar
  cliente_nombre TEXT,
  cliente_telefono TEXT,  -- 10 dígitos
  notas TEXT,
  estado TEXT,            -- pendiente | confirmada | atendida | cancelada | no_asistio
  creada_en TEXT          -- ISO 8601
)

bloqueos(
  id INTEGER PK,
  fecha TEXT,
  hora_inicio TEXT,
  hora_fin TEXT,
  motivo TEXT
)

ajustes(
  clave TEXT PK,
  valor TEXT
)
```

**Por qué se copia `duracion_min` en la cita:** si mañana el tinte dura 100 min, las
citas viejas no deben cambiar de tamaño ni encimarse retroactivamente.

**Zona horaria:** todo se guarda como hora local del salón (`America/Mazatlan`), sin
UTC. El negocio es de una sola ciudad y evita el error clásico de “la cita salió a las
4 a.m.”.

## 4. Reglas de negocio (van en el servidor)

1. **Horario:** lunes a sábado, 09:00–19:00. Domingo cerrado.
2. **Rejilla:** las citas empiezan en múltiplos de 30 min.
3. **Cabe completa:** `hora + duración ≤ 19:00`.
4. **Sin traslape:** dos intervalos `[inicio, fin)` no pueden compartirse, ni con citas
   activas (`pendiente`, `confirmada`, `atendida`) ni con bloqueos.
5. **Anticipación:** mínimo 2 horas; máximo 30 días.
6. **Estados:** `cancelada` y `no_asistio` liberan el horario.
7. **Teléfono:** exactamente 10 dígitos.
8. **Código:** único, 6 caracteres de un alfabeto sin caracteres confundibles.
9. **Estados en el panel:** una cita `cancelada` no se reabre (si vuelve, se crea otra);
   una `no_asistio` sí puede volver a un estado activo, pero antes se vuelve a comprobar
   el traslape porque otra clienta pudo ocupar esa hora.
10. **Bloqueos:** un rango bloqueado no se ofrece ni acepta reservas; el día completo se
    bloquea de 09:00 a 19:00. Un bloqueo no se puede encimar con otro ni con una cita
    activa: primero se cancela o se mueve la cita.

## 5. Contrato de API

| Método | Ruta | Público | Qué hace |
|---|---|---|---|
| GET | `/api/servicios` | Sí | Lista servicios activos |
| GET | `/api/disponibilidad?fecha=YYYY-MM-DD&servicio_id=N` | Sí | Horas libres |
| POST | `/api/citas` | Sí | Crea cita; 409 si el horario se ocupó |
| GET | `/api/citas/:codigo` | Sí | Consulta por código |
| POST | `/api/citas/:codigo/cancelar` | Sí | Cancela |
| GET | `/api/admin/citas?fecha=` | No | Agenda del día |
| PATCH | `/api/admin/citas/:id` | No | Cambia estado |
| POST | `/api/admin/bloqueos` | No | Crea bloqueo |
| DELETE | `/api/admin/bloqueos/:id` | No | Borra bloqueo |
| GET | `/api/admin/reporte?fecha=` | No | Resumen del día |

**Errores:** siempre `{ "error": "mensaje en español", "codigo": "MAQUINA_LEGIBLE" }`.
El 409 por horario ocupado es un caso **esperado**, no una excepción.

Códigos de `POST /api/citas`, para que el mensaje diga **por qué** y no un
«no disponible» genérico:

| Código | HTTP | Cuándo |
|---|---|---|
| `DATOS_INVALIDOS` | 400 | Falta un campo, nombre corto, teléfono mal o aviso no aceptado |
| `HORARIO_INVALIDO` | 400 | Hora fuera de la rejilla de 30 min, o día cerrado por bloqueo |
| `DIA_CERRADO` | 400 | Domingo |
| `FECHA_INVALIDA` | 400 | Fecha pasada o a más de 30 días |
| `FUERA_DE_HORARIO` | 400 | El servicio no termina antes de las 19:00 |
| `MUY_PRONTO` | 400 | Hoy con menos de 2 horas de anticipación |
| `SERVICIO_NO_ENCONTRADO` | 404 | Servicio inactivo o inexistente |
| `HORARIO_OCUPADO` | 409 | Traslape con otra cita; incluye `horas_alternas` |

**Administración:** cabecera `X-Admin-Token` comparada con `ADMIN_TOKEN` del `.env`.
Es suficiente para el alcance; se anota como deuda técnica en ADR-004.

## 6. Wireframes

### 6.1 Inicio (público, móvil)

```
┌────────────────────────────┐
│  Aurora  ·  CitaFácil      │
├────────────────────────────┤
│  Tu belleza, a tu hora.    │
│  Reserva en menos de un    │
│  minuto.                   │
│  [ Reservar ahora ]        │
├────────────────────────────┤
│  Servicios                 │
│  ┌──────────────────────┐  │
│  │ Corte        30 min  │  │
│  │ $250      [Elegir]   │  │
│  └──────────────────────┘  │
│  ┌──────────────────────┐  │
│  │ Tinte        90 min  │  │
│  └──────────────────────┘  │
└────────────────────────────┘
```

### 6.2 Reserva (3 pasos en una pantalla)

```
Servicio: Tinte (90 min)
Fecha:    [ 2026-12-15 ▾ ]
Horas:    09:00  09:30  [10:00]  11:30 …
          12:00  12:30  13:00   15:00
Nombre:   [________________]
Teléfono: [________________]
[x] Acepto el aviso de privacidad
[ Confirmar cita ]
```

### 6.3 Confirmación

```
        ✓ Cita confirmada
   Tinte · mar 15 dic · 10:00
   Código: K7M2QX
   [ Enviar por WhatsApp ]
   [ Consultar o cancelar ]
```

### 6.4 Panel de la dueña

```
Hoy · viernes 11 de diciembre        [+ Bloquear]
12 citas · 9 atendidas · $2,850 estimado
┌──────┬──────────────┬──────────┬─────────┐
│ Hora │ Clienta      │ Servicio │ Estado  │
├──────┼──────────────┼──────────┼─────────┤
│ 09:00│ Ana Ruiz     │ Corte    │ ✓       │
│ 10:00│ Lupita S.    │ Tinte    │ ●       │
│ 11:30│ —            │ —        │ libre   │
└──────┴──────────────┴──────────┴─────────┘
```

## 7. Sistema visual

| Token | Valor | Uso |
|---|---|---|
| `arena` | `#F7F1E8` | Fondo |
| `tinta` | `#2E2A26` | Texto |
| `terracota` | `#B4553C` | Acciones |
| `verde` | `#2F6B5F` | Confirmaciones |
| `arena-2` | `#EDE2D3` | Bloques alternos |

Tipografías: **Fraunces** (títulos) y **Inter** (texto). Contraste AA comprobado.

## 8. Decisiones (ADR)

### ADR-001 · Un solo servicio en producción
**Contexto:** hay que desplegar en una semana y demostrar en vivo.
**Decisión:** Express sirve la API y el `dist/` compilado.
**Consecuencia:** una URL, un despliegue, cero problemas de CORS. Si crece, se separa.

### ADR-002 · SQLite en lugar de PostgreSQL
**Contexto:** el negocio es de una sola sucursal y una sola persona.
**Decisión:** archivo `.db` con `node:sqlite`.
**Consecuencia:** cero instalación; respaldo = copiar un archivo. No sirve para varias
instancias, pero no es el caso.

### ADR-003 · Validar traslapes en el servidor
**Contexto:** dos pestañas pueden reservar la misma hora.
**Decisión:** la comprobación se hace dentro de una transacción en el servidor.
**Consecuencia:** la interfaz puede equivocarse; la base no.

### ADR-004 · Token simple para administración
**Contexto:** una sola administradora; no hay requisito de cuentas.
**Decisión:** `X-Admin-Token` en `.env`.
**Consecuencia:** suficiente para el ejercicio; **deuda técnica** anotada: si hubiera
varias empleadas, se pasa a usuarios con sesión.

### ADR-005 · El WhatsApp del salón va en una variable de entorno
**Contexto:** el mensaje de confirmación se envía desde el celular de la clienta al
número del salón, y ese número todavía no lo ha dado la dueña.
**Decisión:** `VITE_WHATSAPP_SALON` en `.env` (solo dígitos, con lada). Si está vacía,
el botón «Enviar por WhatsApp» **no se muestra**; nunca se inventa un número.
**Consecuencia:** cambiar el número no requiere recompilar la lógica, solo el valor y un
nuevo `build`. La clienta entregó el número el 14/12/2026 (`526675773039`) y ya está
configurado en el `.env` local.

### ADR-006 · La clave del panel se escribe en la pantalla, no viaja en el código
**Contexto:** el panel de la dueña necesita `X-Admin-Token`, pero todo lo que empieza
con `VITE_` acaba dentro del JavaScript público: cualquiera podría abrir el panel.
**Decisión:** el panel vive en `#panel`, pide la clave en un campo `password` y la
guarda en `sessionStorage` (se borra al cerrar la pestaña). La clave real solo existe
en el `.env` del servidor.
**Consecuencia:** la dueña escribe su clave una vez por sesión. Si se olvida, se cambia
`ADMIN_TOKEN` en el `.env` y se reinicia. Es la misma deuda técnica de ADR-004: sin
usuarios ni roles, una sola clave compartida.

### ADR-007 · Dos ingresos distintos, con nombres distintos
**Contexto:** la agenda (CF-09) pide «ingreso estimado» y el reporte (CF-12) pide sumar
solo las atendidas; si se llaman igual, los números no cuadrarán y parecerá un error.
**Decisión:** la agenda devuelve `ingreso_estimado` = citas **pendientes +
confirmadas + atendidas** (lo que va a entrar). El reporte de CF-12 añadirá
`ingreso_cobrado` = solo **atendidas**.
**Consecuencia:** dos cifras con nombre propio. Se explican en pantalla con una línea
de texto para que la dueña no las confunda.

### ADR-008 · Publicación en Render gratuito, con datos iniciales automáticos
**Contexto:** hace falta una URL con HTTPS para la entrega y no hay servidor propio. El
plan gratuito de Render no conserva el disco al redesplegar.
**Decisión:** desplegar en Render con `render.yaml` (Node 24, `npm ci && npm run build`,
`npm start`, salud en `/api/salud`) y **sembrar los datos iniciales al arrancar** solo si
la tabla `servicios` está vacía. `ADMIN_TOKEN` se genera en Render y se entrega por el
gestor de contraseñas, nunca por el chat.
**Consecuencia:** el sitio nunca arranca sin los 5 servicios ni el horario, y las
ediciones de la dueña no se sobrescriben mientras el disco dure. Al redesplegar la base
puede reiniciarse: se acepta para el ejercicio y se documenta; para uso real se pasa a
un plan con disco persistente o a PostgreSQL (ADR-002). El respaldo diario es copiar
`server/data/citafacil.db`.

## 9. Definition of Done

Un ticket está terminado cuando:

- [ ] Cumple todos sus criterios de aceptación.
- [ ] Tiene pruebas automáticas de su regla principal.
- [ ] `npm test` y `npm run build` pasan sin errores.
- [ ] El líder técnico revisó el diff y dejó comentario en Linear.
- [ ] El cliente lo probó y lo aceptó (o pidió cambio y se registró).
