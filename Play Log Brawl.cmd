@echo off
cd /d "%~dp0"
where npm.cmd >nul 2>nul
if errorlevel 1 (
 echo Log Brawl needs Node.js. Install it from https://nodejs.org and run this again.
 pause
 exit /b 1
)
if not exist "node_modules\vite" (
 echo Installing Log Brawl. This only happens once.
 call npm.cmd ci
 if errorlevel 1 (
  pause
  exit /b 1
 )
)
call npm.cmd run dev -- --host 127.0.0.1 --open
if errorlevel 1 pause
