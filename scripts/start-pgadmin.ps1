$ErrorActionPreference = "Stop"
$pgRoot = "C:\Users\YAGO\PostgreSQL"
$pgAdmin = Join-Path $pgRoot "pgsql\pgAdmin 4\runtime\pgAdmin4.exe"

if (-not (Test-Path -LiteralPath $pgAdmin)) {
  Write-Error "pgAdmin nao encontrado em $pgAdmin"
}

powershell -ExecutionPolicy Bypass -File (Join-Path $PSScriptRoot "start-postgres.ps1")
if ($LASTEXITCODE -ne 0) {
  Write-Error "Nao foi possivel iniciar o PostgreSQL."
}

$running = Get-Process -Name "pgAdmin4" -ErrorAction SilentlyContinue
if ($running) {
  Write-Host "pgAdmin ja esta aberto."
  exit 0
}

Start-Process -FilePath $pgAdmin
Write-Host "pgAdmin aberto. Servidor: UaiShop local (uaishop @ 127.0.0.1:5432)"
