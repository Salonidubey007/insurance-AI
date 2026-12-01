@echo off
echo ====================================================
echo Starting InsureAI Backend and Frontend...
echo ====================================================
start "InsureAI Backend" powershell -NoExit -ExecutionPolicy Bypass -File "%~dp0run_backend.ps1"
timeout /t 3 /nobreak >nul
start "InsureAI Frontend" powershell -NoExit -ExecutionPolicy Bypass -File "%~dp0run_frontend.ps1"
echo Services launched in separate terminal windows.
echo Frontend: http://localhost:3000
echo Backend:  http://127.0.0.1:8000/api/docs
pause
