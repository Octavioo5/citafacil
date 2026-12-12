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

### Solución adoptada: Groq (gratis, sin tarjeta)

**1,000 peticiones al día** en el plan gratuito, contra 20 de Google.

```powershell
powershell -ExecutionPolicy Bypass -File scripts\usar-groq.ps1
```

El script abre Groq, pide la clave, comprueba que sea válida, elige el mejor modelo que
acepte *tool calling*, la guarda en el `.env` de Hermes, declara el proveedor
`providers.groq` (Groq no viene en el registro interno, pero Hermes acepta proveedores
declarados a mano) y hace una prueba real.

**Contra:** el plan gratuito da solo **8,000 tokens por minuto**. Por eso:

- No pegar documentos largos en el chat; pedirle que lea los archivos con sus herramientas.
- Si aparece un `429` por tokens, esperar un minuto y repetir el ticket.
- Para tareas cortas, `-Modelo openai/gpt-oss-20b` gasta menos.

Alternativas si Groq no basta:

| Proveedor | Coste | Límite |
|---|---|---|
| OpenRouter | $10 una vez | 1,000 peticiones/día en modelos `:free` → `scripts\usar-openrouter.ps1` |
| Google con facturación activa | ~$1–3 el proyecto | Sin límite diario práctico |
| Gemini gratuito | $0 | 20 peticiones/día por modelo |

Para volver a Gemini: `scripts\usar-groq.ps1 -Revertir`.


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
