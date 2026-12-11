@echo off
REM ===================================================================
REM  Double-click this ONE file to start PIXE.
REM  It opens two windows (backend + frontend) and keeps them alive.
REM  Then open  http://localhost:5173  in your browser.
REM ===================================================================
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo  Node.js is not installed - PIXE needs it to run.
  echo  Install it from https://nodejs.org  then double-click this file again.
  echo.
  pause
  exit /b
)

echo Starting PIXE...
start "PIXE backend"  "%~dp0run-backend.bat"
start "PIXE frontend" "%~dp0run-frontend.bat"

echo.
echo  Two windows are opening: BACKEND (brain) and FRONTEND (app).
echo  Keep BOTH open, then go to:  http://localhost:5173
echo.
echo  Give it ~10 seconds the first time. This window can be closed.
timeout /t 6 /nobreak >nul
