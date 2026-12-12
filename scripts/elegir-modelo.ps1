# CitaFacil - Elige un modelo de Gemini que todavia tenga cupo hoy
#
# Cuando Hermes diga "429 Too Many Requests", corre:
#   powershell -ExecutionPolicy Bypass -File scripts\elegir-modelo.ps1
#
# El cupo gratuito de Google es POR MODELO: si uno se agota, otro puede seguir
# sirviendo el mismo dia. El script prueba en orden de calidad y deja Hermes
# apuntando al primero que responda.

$ErrorActionPreference = "Stop"

$hermes  = "C:\Users\Octav\AppData\Local\hermes\bin\hermes.exe"
$envFile = "C:\Users\Octav\AppData\Local\hermes\.env"

# De mejor a mas economico. Los "lite" tienen mas cupo y responden mas rapido.
$candidatos = @(
  "gemini-3.8-flash",
  "gemini-3.5-flash",
  "gemini-3.6-flash",
  "gemini-flash-latest",
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-flash-lite-latest"
)

Write-Host ""
Write-Host "=== Buscando un modelo con cupo disponible ===" -ForegroundColor Cyan
Write-Host ""

if (-not (Test-Path $envFile)) {
  Write-Host "No encuentro $envFile" -ForegroundColor Red
  exit 1
}

$linea = Select-String -Path $envFile -Pattern '^GOOGLE_API_KEY=' | Select-Object -First 1
if (-not $linea) {
  Write-Host "No hay GOOGLE_API_KEY en el .env de Hermes." -ForegroundColor Red
  exit 1
}
$clave = ($linea.Line -split '=', 2)[1].Trim()

$elegido = $null

foreach ($modelo in $candidatos) {
  $cuerpo = @{ contents = @(@{ parts = @(@{ text = "Di solo: ok" }) }) } | ConvertTo-Json -Depth 5
  $url = "https://generativelanguage.googleapis.com/v1beta/models/$modelo`:generateContent?key=$clave"
  try {
    $null = Invoke-RestMethod -Uri $url -Method Post -ContentType "application/json" `
              -Body $cuerpo -TimeoutSec 40
    Write-Host ("  OK      {0}" -f $modelo) -ForegroundColor Green
    $elegido = $modelo
    break
  } catch {
    Write-Host ("  sin cupo {0}" -f $modelo) -ForegroundColor DarkGray
  }
}

Write-Host ""

if (-not $elegido) {
  Write-Host "Ningun modelo respondio. Puede ser:" -ForegroundColor Yellow
  Write-Host "  - el cupo diario de tu cuenta ya se agoto (se renueva manana), o"
  Write-Host "  - la clave cambio o hay un problema de red."
  Write-Host ""
  Write-Host "Alternativa sin esperar (crea una clave gratis, sin tarjeta):" -ForegroundColor Yellow
  Write-Host "  powershell -ExecutionPolicy Bypass -File scripts\usar-openrouter.ps1"
  exit 1
}

& $hermes config set model.default $elegido | Out-Null

Write-Host ("Hermes usara: {0}" -f $elegido) -ForegroundColor Green
& $hermes config get model

Write-Host ""
Write-Host "Comprobando que Hermes responde..."
Write-Host ""
& $hermes -z "Responde solo con la palabra: listo"

Write-Host ""
Write-Host "Si salio 'listo', puedes volver a la ventana de Hermes y repetir el ticket." -ForegroundColor Green
Write-Host ""
