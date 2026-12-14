# Configuración de Hermes + Linear

> Dos pasos necesitan que **tú** estés frente a la computadora, porque abren el navegador
> y piden tu cuenta. Son ~5 minutos. Después, todo se hace desde la terminal o desde Linear.

---

## Paso 1 · Darle un modelo a Hermes

Abre **una ventana nueva** de PowerShell (importante: nueva, para que tome el PATH) y ejecuta:

```powershell
hermes setup
```

Te va a preguntar **«How do you want to power Hermes?»**. Elige una:

| Opción | Cuándo elegirla | Qué necesitas |
|---|---|---|
| **Free, start now** | Si aparece, es lo más rápido | Nada: usa `nous/welcome` sin cuenta |
| **Use my own API key** | Si la opción gratis no aparece o se agota | Una clave (ver abajo) |
| **Sign in to Nous Portal** | Solo si ya tienes suscripción | Cuenta de pago |

> El instalador ya creó la configuración, así que es posible que «Free, start now» **no**
> aparezca. En ese caso usa una clave.

### Clave gratuita recomendada: Google AI Studio

1. Entra a `https://aistudio.google.com/apikey` con tu cuenta de Google.
2. **Create API key** → copiar.
3. En `hermes setup` elige **Use my own API key → Google**, pega la clave y acepta el
   modelo que proponga (Gemini tiene 1M de contexto, más que suficiente).
4. No requiere tarjeta.

Alternativa: OpenRouter (`https://openrouter.ai/keys`), que también tiene modelos gratis.

### Verificar que responde

```powershell
hermes -z "Responde solo: listo"
```

Debe imprimir `listo` sin errores. **Captura esta pantalla: es la evidencia E-01.**

---

## Paso 2 · Conectar Linear

En la misma terminal:

```powershell
hermes connectors connect linear
```

1. Imprime un enlace y abre el navegador.
2. Inicia sesión en Linear y **autoriza**.
3. Vuelve a la terminal: debe decir que quedó conectado.

Verificar:

```powershell
hermes connectors list
```

`linear` debe aparecer como **connected**.

Prueba real (dentro de Hermes):

```powershell
cd C:\Users\Octav\Documents\reservas-citas
hermes --tui
```

Y escribe:

```
Lista mis equipos de Linear y el proyecto CitaFácil si ya existe.
```

**Captura: evidencia E-02.**

---

## Paso 3 · Crear el tablero desde Hermes

Dentro de la TUI, usar el **prompt 1** de `prompts/hermes.md`. Hermes leerá
`backlog/BACKLOG.md` y creará el proyecto y las 19 tareas.

Si Linear no responde o falla la conexión:

1. No te detengas: importa `backlog/linear-import.csv` a mano
   (**Settings → Import → CSV**).
2. Al final del día se reintenta la conexión.
3. Anótalo en la bitácora: es un incidente real y documentarlo también cuenta.

---

## Problemas frecuentes

| Síntoma | Causa | Solución |
|---|---|---|
| `hermes: command not found` | Terminal abierta antes de instalar | Cerrar y abrir una nueva |
| `No API key found` | No se completó el setup | `hermes setup` de nuevo |
| `The free tier is not available` | Ya se usó el trial en este equipo | Usar clave de Google/OpenRouter |
| Linear pide permisos otra vez | Token vencido | `hermes connectors connect linear --reconnect` |
| Hermes responde lento | Modelo gratuito saturado | Cambiar a Gemini (`hermes model`) |
| `429 Too Many Requests` de Google | Se agotó el cupo diario de ese modelo | Cambiar de proveedor (ver abajo) |
| Hermes «se queda pensando» 10 minutos | Está reintentando tras un 429 | Ya se configuró `agent.api_max_retries = 1`: ahora falla al instante |

### El cupo gratuito de Google no alcanza (comprobado)

El 2026-12-11, a mitad del ticket CF-05, Hermes se quedó 10 minutos esperando y luego
abandonó. El registro decía, textualmente:

```
Rate limit exceeded for model gemini-3.8-flash
(limit: 20 requests per day on Free Tier). Please retry in 4h12m21s
```

Son **20 peticiones al día por modelo**, y Hermes gasta de 3 a 10 por mensaje. Un solo
ticket agota el cupo del modelo en unos 10 minutos. Rotar entre modelos
(`scripts/elegir-modelo.ps1`) ayuda, pero suma 20 más por modelo: **no sostiene 19
tickets**.

Medido ese día, llamando a la API modelo por modelo:

| Modelo | Estado |
|---|---|
| `gemini-3.5-flash` | agotado (429) |
| `gemini-3.6-flash` | agotado (429) |
| `gemini-3.8-flash` | agotado a los 20 minutos de uso |
| `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` | disponibles |

### Groq: probado y descartado (2026-12-12)

Se probó Groq porque ofrece **1,000 peticiones al día** gratis y sin tarjeta. **No
sirve**, y conviene saber por qué antes de volver a intentarlo:

```
413 Request too large for model `openai/gpt-oss-120b`
on tokens per minute (TPM): Limit 8000
```

Hermes, **solo con su prompt de sistema y sus herramientas, ya pesa ~11,400 tokens**.
El plan gratuito de Groq permite 8,000 tokens por minuto, así que rechaza la petición
incluso antes de empezar a conversar. No es configuración: es un muro del plan.

`scripts/usar-groq.ps1` sigue existiendo, pero ahora avisa de esto y solo corre si se
le pasa `-Forzar`. La clave quedó guardada en el `.env`; el proveedor `providers.groq`
está declarado en `config.yaml` por si algún día hay plan de pago.

### Estrategia adoptada: rotar los modelos de Gemini

Como el cupo es de 20 peticiones **por modelo**, y hay 7 modelos usables, se pueden
sumar ~140 peticiones al día sin pagar. Cuando aparezca un `429`:

```powershell
powershell -ExecutionPolicy Bypass -File scripts\elegir-modelo.ps1
```

Prueba en este orden y deja Hermes en el primero que responda:

`gemini-3.8-flash` → `gemini-3.5-flash` → `gemini-3.6-flash` → `gemini-flash-latest` →
`gemini-3.5-flash-lite` → `gemini-3.1-flash-lite` → `gemini-flash-lite-latest`

Reglas para que rinda el cupo:

- **Un ticket a la vez** y prompts cortos; no pegar documentos en el chat (que los lea
  con sus herramientas).
- No pedirle explicaciones ni resúmenes extra: cada respuesta gasta una petición.
- Si un ticket es grande, partirlo en dos.
- Los *lite* responden más rápido y suelen tener cupo cuando los `flash` ya no.
- **No uses los alias `-latest`** (`gemini-flash-latest`, `gemini-flash-lite-latest`):
  se resuelven al modelo base del momento y, si ese está agotado, siguen fallando.
  Usa el nombre concreto (`gemini-3.5-flash-lite`).
- Los *lite* tienen además un límite de **250,000 tokens de entrada por minuto**. Un
  turno largo puede rozarlo y devolver `429 ... retry in 48s`; se espera un minuto y
  se repite, sin cambiar de modelo.

Si aun así no alcanza:

| Proveedor | Coste | Límite |
|---|---|---|
| OpenRouter | $10 una vez | 1,000 peticiones/día en modelos `:free` → `scripts\usar-openrouter.ps1` |
| Google con facturación activa | ~$1–3 el proyecto | Sin límite diario práctico |
| Nous Portal | suscripción | Incluye herramientas y 300+ modelos |



## Dónde quedó todo

| Cosa | Ruta |
|---|---|
| Programa | `C:\Users\Octav\AppData\Local\hermes\bin\hermes.exe` |
| Configuración | `C:\Users\Octav\AppData\Local\hermes\config.yaml` |
| Secretos | `C:\Users\Octav\AppData\Local\hermes\.env` |
| Proyecto | `C:\Users\Octav\Documents\reservas-citas` |

---

## Evidencia que se toma aquí

- **E-01:** `hermes -z "Responde solo: listo"` + `hermes --version`.
- **E-02:** `hermes connectors list` con `linear connected` y/o la pantalla de autorización.
- **E-03:** el tablero con las 19 tareas (después del prompt 1).
