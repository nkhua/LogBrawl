@echo off
cd /d "%~dp0"
where.exe npm.cmd >nul 2>nul
if errorlevel 1 (
    echo Node.js and npm are required to play Log Brawl.
    echo Install Node.js, then run this launcher again.
    pause
    exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
    echo Installing Log Brawl dependencies in this folder...
    call npm.cmd ci --no-audit --no-fund
    if errorlevel 1 (
        echo Dependency installation failed. Check your connection and try again.
        pause
        exit /b 1
    )
)
call npm.cmd run dev -- --host 127.0.0.1 --open
if errorlevel 1 pause
