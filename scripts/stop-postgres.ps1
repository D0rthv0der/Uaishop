$ErrorActionPreference = "Stop"
$pgBin = "C:\Users\YAGO\PostgreSQL\pgsql\bin"
$dataDir = "C:\Users\YAGO\PostgreSQL\data"

& "$pgBin\pg_ctl.exe" -D $dataDir stop
if ($LASTEXITCODE -eq 0) {
  Write-Host "PostgreSQL parado."
}
