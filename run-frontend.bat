@echo off
title PIXE frontend (keep this window open)
cd /d "%~dp0frontend"
:loop
echo ==================================================
echo   PIXE FRONTEND - the app
echo   Open http://localhost:5173 in your browser.
echo   Keep this window OPEN while you use PIXE.
echo ==================================================
echo.
call npm run dev
echo.
echo [ frontend stopped - restarting in 3 seconds... ]
timeout /t 3 /nobreak >nul
goto loop
