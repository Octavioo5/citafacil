# CitaFacil - Cambia Hermes Agent a OpenRouter (modelo gratuito, sin tarjeta)
#
# Uso normal:
#   powershell -ExecutionPolicy Bypass -File scripts\usar-openrouter.ps1
#
# Volver a Gemini (como estaba):
#   powershell -ExecutionPolicy Bypass -File scripts\usar-openrouter.ps1 -Revertir

param(
  [switch]$Revertir,
  [string]$Modelo = "nvidia/nemotron-3-ultra-550b-a55b:free"
)

$ErrorActionPreference = "Stop"

$hermes  = "C:\Users\Octav\AppData\Local\hermes\bin\hermes.exe"
$envFile = "C:\Users\Octav\AppData\Local\hermes\.env"

function Linea($texto = "") { Write-Host $texto }

Write-Host ""
Write-Host "=== CitaFacil :: configurar Hermes ===" -ForegroundColor Cyan
Write-Host ""

if ($Revertir) {
  & $hermes config set model.default "gemini-3.5-flash" | Out-Null
  & $hermes config set model.provider "gemini" | Out-Null
  Write-Host "Hermes vuelve a Gemini (gemini-3.5-flash)." -ForegroundColor Green
  & $hermes config get model
  exit 0
}

# ---------------------------------------------------------------- 1. la clave
Write-Host "Paso 1. Se va a abrir OpenRouter en el navegador."
Write-Host "        Crea la cuenta con Google (es gratis y NO pide tarjeta)."
Write-Host "        Luego entra a Keys y pulsa 'Create Key'. Copia la clave."
Write-Host ""
Start-Process "https://openrouter.ai/keys"
Write-Host ""

$secure = Read-Host "Pega aqui la clave (sk-or-v1-...) y pulsa Enter" -AsSecureString
$ptr = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)
try   { $clave = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ptr) }
finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ptr) }

$clave = ($clave -as [string]).Trim()

if (-not $clave) {
  Write-Host "No pegaste ninguna clave. No se cambio nada." -ForegroundColor Red
  exit 1
}
if ($clave -notmatch '^sk-or-') {
  Write-Host "Esa clave no parece de OpenRouter (debe empezar con 'sk-or-'). No se cambio nada." -ForegroundColor Red
  exit 1
}

# ------------------------------------------------------- 2. comprobar la clave
Write-Host ""
Write-Host "Paso 2. Comprobando la clave con OpenRouter..."
try {
  $r = Invoke-RestMethod -Uri "https://openrouter.ai/api/v1/key" `
        -Headers @{ Authorization = "Bearer $clave" } -TimeoutSec 25
  $etiqueta = $r.data.label
  $limite   = $r.data.limit
  $libre    = $r.data.limit_remaining
  Write-Host ("  Clave valida ({0}). Limite: {1} / Disponible: {2}" -f $etiqueta, $limite, $libre) -ForegroundColor Green
} catch {
  Write-Host ("  Aviso: no se pudo verificar ({0})." -f $_.Exception.Message) -ForegroundColor Yellow
  $seguir = Read-Host "  Continuar de todas formas? (s/n)"
  if ($seguir -notmatch '^[sS]') { Write-Host "Cancelado."; exit 1 }
}

# --------------------------------------------------------- 3. guardar la clave
Write-Host ""
Write-Host "Paso 3. Guardando la clave en el archivo de configuracion de Hermes..."
$lineas = @()
if (Test-Path $envFile) {
  $lineas = Get-Content $envFile | Where-Object { $_ -notmatch '^\s*OPENROUTER_API_KEY\s*=' }
}
$lineas += "OPENROUTER_API_KEY=$clave"
# Se escribe sin BOM: un BOM al inicio rompe la primera variable del archivo.
$sinBom = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllLines($envFile, [string[]]$lineas, $sinBom)
Write-Host "  Guardada en $envFile (no se muestra en pantalla ni va al repositorio)." -ForegroundColor Green

# ------------------------------------------------- 4. apuntar Hermes al modelo
Write-Host ""
Write-Host "Paso 4. Configurando Hermes para usar el modelo gratuito..."
& $hermes config set model.provider "openrouter" | Out-Null
& $hermes config set model.default  $Modelo      | Out-Null
Linea
& $hermes config get model

# ------------------------------------------------------------- 5. prueba real
Write-Host ""
Write-Host "Paso 5. Probando que Hermes responda..."
Write-Host ""
& $hermes -z "Responde solo con la palabra: listo"

Write-Host ""
Write-Host "Listo. Si arriba salio 'listo', ya puedes abrir:  hermes --tui" -ForegroundColor Green
Write-Host "Si salio un error, corre:  powershell -ExecutionPolicy Bypass -File scripts\usar-openrouter.ps1 -Revertir" -ForegroundColor Yellow
Write-Host ""
