@echo off
setlocal EnableExtensions
title New Gym - Simples
cd /d "%~dp0"

echo New Gym - modo simples
echo.

where node >nul 2>&1 || (echo Node.js nao encontrado. Instale em https://nodejs.org/ & pause & exit /b 1)
where npm >nul 2>&1 || (echo npm nao encontrado. Reinstale Node.js. & pause & exit /b 1)

if not exist "node_modules\" (
  echo Instalando dependencias...
  call npm install || (echo Falha no npm install. & pause & exit /b 1)
)

set "PORT=3335"
netstat -ano | findstr /C:":3335 " | findstr LISTENING >nul
if not errorlevel 1 (
  set "PORT=3334"
)

echo Abrindo navegador em http://localhost:%PORT%/app
start "" "http://localhost:%PORT%/app"
echo.
echo Iniciando API... (nao feche esta janela)
echo Porta: %PORT%
echo.
set PORT=%PORT%
npm run dev

echo.
echo A API foi encerrada.
pause

