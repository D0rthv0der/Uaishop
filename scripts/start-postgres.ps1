$ErrorActionPreference = "Stop"
$pgRoot = "C:\Users\YAGO\PostgreSQL"
$pgBin = Join-Path $pgRoot "pgsql\bin"
$dataDir = Join-Path $pgRoot "data"
$logFile = Join-Path $pgRoot "logfile.log"

if (-not (Test-Path (Join-Path $pgBin "pg_ctl.exe"))) {
  Write-Error "PostgreSQL nao encontrado em $pgBin"
}

$status = & "$pgBin\pg_ctl.exe" -D $dataDir status 2>&1
if ($LASTEXITCODE -eq 0) {
  Write-Host "PostgreSQL ja esta em execucao."
  exit 0
}

& "$pgBin\pg_ctl.exe" -D $dataDir -l $logFile start
if ($LASTEXITCODE -ne 0) {
  Write-Error "Falha ao iniciar o PostgreSQL. Veja $logFile"
}

Write-Host "PostgreSQL iniciado em localhost:5432"
