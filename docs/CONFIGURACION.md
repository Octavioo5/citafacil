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
| `429 Too Many Requests` de Google | Se agotó el cupo diario **de ese modelo** | `powershell -ExecutionPolicy Bypass -File scripts\elegir-modelo.ps1` |

### Cuando Google dice 429 (cupo agotado)

El plan gratuito de Google limita las peticiones **por modelo y por día**. Un ticket de
Hermes gasta decenas de peticiones, así que se agota rápido. Lo comprobado el 2026-12-11:

| Modelo | Estado ese día |
|---|---|
| `gemini-3.5-flash` | agotado (429) |
| `gemini-3.6-flash` | agotado (429) |
| `gemini-3.8-flash` | **disponible** |
| `gemini-3.5-flash-lite`, `gemini-3.1-flash-lite` | disponibles |

Por eso **no hay que esperar al día siguiente**: se cambia de modelo. El script
`scripts/elegir-modelo.ps1` prueba la lista de mejor a más económico y deja Hermes
apuntando al primero que responda.

Si ningún modelo responde, queda la alternativa de **OpenRouter** (cuenta gratis, sin
tarjeta, 50 peticiones diarias en sus modelos `:free`):

```powershell
powershell -ExecutionPolicy Bypass -File scripts\usar-openrouter.ps1
```

Para volver a Gemini después: el mismo script con `-Revertir`.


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
