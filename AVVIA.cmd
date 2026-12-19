@echo off
setlocal
title Vendicatori - Arcade
where node.exe >nul 2>nul
if errorlevel 1 (
  echo Installa Node.js 22.20 o successivo sul PC ospitante.
  pause
  exit /b 1
)
node.exe --no-warnings "%~dp0avvio.cjs"
if errorlevel 1 pause
