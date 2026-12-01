$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location "$ScriptDir\backend"

if (-not (Test-Path ".\venv\Scripts\python.exe")) {
    Write-Host "Creating Python virtual environment..." -ForegroundColor Cyan
    python -m venv venv
    $Python = ".\venv\Scripts\python.exe"
    Write-Host "Installing dependencies..." -ForegroundColor Cyan
    & $Python -m pip install -r requirements.txt
} else {
    $Python = ".\venv\Scripts\python.exe"
    if (-not (Test-Path ".\venv\Scripts\uvicorn.exe")) {
        Write-Host "Installing dependencies..." -ForegroundColor Cyan
        & $Python -m pip install -r requirements.txt
    }
}

Write-Host "==================================================" -ForegroundColor Green
Write-Host " InsureAI Backend Running" -ForegroundColor Green
Write-Host " API:  http://127.0.0.1:8000" -ForegroundColor Cyan
Write-Host " Docs: http://127.0.0.1:8000/api/docs" -ForegroundColor Cyan
Write-Host "==================================================" -ForegroundColor Green
& $Python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload --reload-dir app
