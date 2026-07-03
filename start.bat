@echo off
setlocal

set "SCRIPT_DIR=%~dp0"
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%SCRIPT_DIR%start.ps1"

if errorlevel 1 (
    echo.
    echo Failed to start XinKe services.
    pause
)
