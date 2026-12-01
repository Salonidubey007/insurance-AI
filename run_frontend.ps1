$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location "$ScriptDir\frontend"

if (-not (Test-Path ".\node_modules\react")) {
    npm install --legacy-peer-deps --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) {
        throw "Failed to install frontend dependencies."
    }
}

Write-Host "Frontend: http://localhost:3000"
npm start
