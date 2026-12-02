$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $projectRoot
$runtime = (Get-Command node).Source
$localDirectory = Join-Path $projectRoot '.local'
New-Item -ItemType Directory -Force -Path $localDirectory | Out-Null

if (-not (Test-Path -LiteralPath (Join-Path $projectRoot '.env'))) {
    & $runtime 'node_modules/tsx/dist/cli.mjs' 'scripts/prepare-local.ts'
    if ($LASTEXITCODE -ne 0) { throw 'Falha ao preparar o ambiente.' }
}

$dbPort = Get-NetTCPConnection -LocalPort 55432 -State Listen -ErrorAction SilentlyContinue
if (-not $dbPort) {
    Start-Process -FilePath $runtime -ArgumentList @('node_modules/tsx/dist/cli.mjs', 'scripts/local-db.ts') -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $localDirectory 'postgres.stdout.log') -RedirectStandardError (Join-Path $localDirectory 'postgres.stderr.log') | Out-Null
    $ready = $false
    for ($i = 0; $i -lt 60; $i++) {
        Start-Sleep -Milliseconds 500
        if (Get-NetTCPConnection -LocalPort 55432 -State Listen -ErrorAction SilentlyContinue) { $ready = $true; break }
    }
    if (-not $ready) { throw 'PostgreSQL não iniciou. Consulte .local/postgres.stderr.log.' }
}

& $runtime 'node_modules/prisma/build/index.js' 'migrate' 'deploy'
if ($LASTEXITCODE -ne 0) { throw 'Falha ao aplicar migrações.' }
& $runtime 'node_modules/tsx/dist/cli.mjs' 'scripts/setup-link.ts'

$appPort = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue
if (-not $appPort) {
    Start-Process -FilePath $runtime -ArgumentList @('node_modules/next/dist/bin/next', 'dev', '--hostname', '127.0.0.1') -WorkingDirectory $projectRoot -WindowStyle Hidden -RedirectStandardOutput (Join-Path $localDirectory 'app.stdout.log') -RedirectStandardError (Join-Path $localDirectory 'app.stderr.log') | Out-Null
}

$responding = $false
for ($i = 0; $i -lt 60; $i++) {
    try {
        $response = Invoke-WebRequest -Uri 'http://127.0.0.1:3000/api/health' -UseBasicParsing -TimeoutSec 10
        if ($response.StatusCode -eq 200) { $responding = $true; break }
    } catch { Start-Sleep -Milliseconds 500 }
}
if (-not $responding) { throw 'Aplicação não respondeu. Consulte .local/app.stderr.log.' }
Write-Output 'CRM disponível em http://localhost:3000. Para criar sua conta, abra .local/Primeiro acesso.url.'
