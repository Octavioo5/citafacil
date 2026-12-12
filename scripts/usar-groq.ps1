# CitaFacil - Conecta Hermes Agent a Groq (gratis, sin tarjeta)
#
# Uso normal (te pide la clave):
#   powershell -ExecutionPolicy Bypass -File scripts\usar-groq.ps1
#
# Volver a Gemini:
#   powershell -ExecutionPolicy Bypass -File scripts\usar-groq.ps1 -Revertir
#
# Por que Groq: 1,000 peticiones al dia en el plan gratuito (Google da 20 y por eso
# Hermes se quedaba sin cupo a los 10 minutos). La contra: solo 8,000 tokens por
# minuto, asi que conviene pedirle a Hermes tareas cortas y no pegarle documentos
# enteros en el chat.

param(
  [string]$Clave  = "",
  [string]$Modelo = "",
  [switch]$Revertir,
  [switch]$Forzar
)

$ErrorActionPreference = "Stop"

$hermes  = "C:\Users\Octav\AppData\Local\hermes\bin\hermes.exe"
$envFile = "C:\Users\Octav\AppData\Local\hermes\.env"
$baseUrl = "https://api.groq.com/openai/v1"

# De mejor a mas ligero para trabajo con herramientas.
$preferidos = @(
  "openai/gpt-oss-120b",
  "qwen/qwen3.8-27b",
  "openai/gpt-oss-20b",
  "llama-3.3-70b-versatile",
  "llama-3.1-8b-instant"
)

Write-Host ""
Write-Host "=== CitaFacil :: conectar Hermes con Groq ===" -ForegroundColor Cyan
Write-Host ""

if ($Revertir) {
  & $hermes config set model.provider "gemini" | Out-Null
  & $hermes config set model.default  "gemini-3.8-flash" | Out-Null
  Write-Host "Hermes vuelve a Gemini (gemini-3.8-flash)." -ForegroundColor Green
  & $hermes config get model
  exit 0
}

# ------------------------------------------------------------------ 1. la clave
if (-not $Forzar) {
  Write-Host "ALTO: Groq gratis NO sirve para Hermes (probado el 2026-12-12)." -ForegroundColor Red
  Write-Host ""
  Write-Host "  El plan gratuito da 8,000 tokens por minuto (TPM)."
  Write-Host "  Hermes, solo con su prompt de sistema y sus herramientas, ya pesa ~11,400 tokens."
  Write-Host "  Groq responde 413 'Request too large' antes de empezar a conversar:"
  Write-Host ""
  Write-Host "    413 Request too large for model openai/gpt-oss-120b ... (TPM): Limit 8000"
  Write-Host ""
  Write-Host "  No es un ajuste de configuracion: es un muro del plan gratuito." -ForegroundColor Yellow
  Write-Host "  Alternativas:"
  Write-Host "    scripts\elegir-modelo.ps1    (Gemini: 20 peticiones/dia por modelo, rotando ~140)"
  Write-Host "    scripts\usar-openrouter.ps1  (OpenRouter: 50/dia gratis; 1,000/dia con \$10)"
  Write-Host ""
  Write-Host "  Si aun asi quieres configurarlo: agrega -Forzar" -ForegroundColor DarkGray
  exit 1
}

if (-not $Clave) {
  Write-Host "Paso 1. Se abre Groq en el navegador."
  Write-Host "        Entra con tu cuenta de Google (no pide tarjeta)."
  Write-Host "        Pulsa 'Create API Key', ponle un nombre y copiala."
  Write-Host ""
  Start-Process "https://console.groq.com/keys"
  Write-Host ""
  $secure = Read-Host "Pega aqui la clave (gsk_...) y pulsa Enter" -AsSecureString
  $ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
  try     { $Clave = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
  finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }
}

$Clave = "$Clave".Trim()

if (-not $Clave) {
  Write-Host "No hay clave. No se cambio nada." -ForegroundColor Red
  exit 1
}
if ($Clave -notmatch '^gsk_') {
  Write-Host "Esa clave no parece de Groq (debe empezar con 'gsk_'). No se cambio nada." -ForegroundColor Red
  exit 1
}

# --------------------------------------------------------- 2. validar la cuenta
Write-Host ""
Write-Host "Paso 2. Comprobando la clave con Groq..."
$cabeceras = @{ Authorization = "Bearer $Clave" }
try {
  $lista = Invoke-RestMethod -Uri "$baseUrl/models" -Headers $cabeceras -TimeoutSec 30
} catch {
  Write-Host "  Groq rechazo la clave o no hay conexion." -ForegroundColor Red
  Write-Host ("  Detalle: {0}" -f $_.Exception.Message)
  exit 1
}

$disponibles = @($lista.data | ForEach-Object { $_.id })
Write-Host ("  Clave valida. Modelos visibles: {0}" -f $disponibles.Count) -ForegroundColor Green

# ------------------------------------------------------------ 3. elegir modelo
Write-Host ""
Write-Host "Paso 3. Buscando un modelo que acepte herramientas (tool calling)..."

$elegido = $null
$candidatos = @()
if ($Modelo) { $candidatos = @($Modelo) }
$candidatos += ($preferidos | Where-Object { $disponibles -contains $_ -and $candidatos -notcontains $_ })
if (-not $candidatos) { $candidatos = $disponibles }

foreach ($m in $candidatos) {
  $cuerpo = @{
    model    = $m
    messages = @(@{ role = "user"; content = "Usa la herramienta ping." })
    tools    = @(@{
      type     = "function"
      function = @{
        name        = "ping"
        description = "Devuelve pong"
        parameters  = @{ type = "object"; properties = @{} }
      }
    })
    tool_choice = "auto"
    max_tokens  = 50
  } | ConvertTo-Json -Depth 8

  try {
    $null = Invoke-RestMethod -Uri "$baseUrl/chat/completions" -Method Post `
              -Headers $cabeceras -ContentType "application/json" -Body $cuerpo -TimeoutSec 60
    Write-Host ("  OK      {0}" -f $m) -ForegroundColor Green
    $elegido = $m
    break
  } catch {
    Write-Host ("  descarta {0}" -f $m) -ForegroundColor DarkGray
  }
}

if (-not $elegido) {
  Write-Host ""
  Write-Host "Ningun modelo acepto una prueba con herramientas. No se cambio nada." -ForegroundColor Red
  Write-Host "Prueba mas tarde o revisa los modelos disponibles en https://console.groq.com/docs/models"
  exit 1
}

# --------------------------------------------------------- 4. guardar la clave
Write-Host ""
Write-Host "Paso 4. Guardando la clave en el archivo de configuracion de Hermes..."
$lineas = @()
if (Test-Path $envFile) {
  $lineas = Get-Content $envFile | Where-Object { $_ -notmatch '^\s*GROQ_API_KEY\s*=' }
}
$lineas += "GROQ_API_KEY=$Clave"
$sinBom = New-Object System.Text.UTF8Encoding($false)   # con BOM se rompe la primera variable
[IO.File]::WriteAllLines($envFile, [string[]]$lineas, $sinBom)
Write-Host "  Guardada. No se muestra en pantalla ni va al repositorio." -ForegroundColor Green

# ------------------------------------------- 5. declarar el proveedor en Hermes
Write-Host ""
Write-Host "Paso 5. Configurando Hermes..."
& $hermes config set providers.groq.name     "Groq"     | Out-Null
& $hermes config set providers.groq.base_url $baseUrl   | Out-Null
& $hermes config set providers.groq.key_env  "GROQ_API_KEY" | Out-Null
& $hermes config set providers.groq.enabled  true       | Out-Null
& $hermes config set model.provider "groq"              | Out-Null
& $hermes config set model.default  $elegido            | Out-Null
& $hermes config get model

# --------------------------------------------------------------- 6. prueba real
Write-Host ""
Write-Host "Paso 6. Probando que Hermes responda con Groq..."
Write-Host ""
& $hermes -z "Responde solo con la palabra: listo"

Write-Host ""
Write-Host ("Listo. Hermes usa {0} de Groq." -f $elegido) -ForegroundColor Green
Write-Host ""
Write-Host "Ten en cuenta los limites del plan gratuito:" -ForegroundColor Yellow
Write-Host "  - 1,000 peticiones al dia (mucho mejor que las 20 de Google)."
Write-Host "  - 8,000 tokens por minuto: no le pegues documentos largos en el chat;"
Write-Host "    pidele que lea los archivos con sus herramientas."
Write-Host "  - Si ves '429' por tokens, espera un minuto y repite el ticket."
Write-Host ""
