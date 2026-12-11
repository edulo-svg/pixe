@echo off
title PIXE backend (keep this window open)
cd /d "%~dp0backend"
:loop
echo ==================================================
echo   PIXE BACKEND - the "brain"
echo   Running on http://localhost:8787
echo   Keep this window OPEN while you use PIXE.
echo ==================================================
echo.
call npm run dev
echo.
echo [ backend stopped - restarting in 3 seconds... ]
echo [ to stop PIXE for good, just close this window. ]
timeout /t 3 /nobreak >nul
goto loop
