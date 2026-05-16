@echo off
setlocal EnableExtensions
title New Gym - Inicializador

cd /d "%~dp0"
set "LOG=%~dp0new-gym-launch.log"
echo [%date% %time%] Iniciando New Gym > "%LOG%"

echo ============================================
echo          NEW GYM - INICIALIZADOR
echo ============================================
echo Pasta: %~dp0
echo.

where node >nul 2>&1
if errorlevel 1 goto :no_node
where npm >nul 2>&1
if errorlevel 1 goto :no_npm

if not exist "node_modules\" (
  echo Instalando dependencias da primeira execucao...
  call npm install >> "%LOG%" 2>&1
  if errorlevel 1 goto :npm_install_error
)

set "PORT=3335"
call :choose_port
echo Porta escolhida: %PORT%
echo [%date% %time%] Porta escolhida %PORT% >> "%LOG%"

echo Iniciando API em nova janela...
start "New Gym API" cmd /k "cd /d ""%~dp0"" & set PORT=%PORT% & npm run dev"

echo Aguardando API subir...
timeout /t 4 >nul

echo Abrindo interface web...
start "" "http://localhost:%PORT%/app"

echo.
echo Se o navegador nao abrir, use:
echo http://localhost:%PORT%/app
echo.
echo Log salvo em:
echo %LOG%
echo.
pause
exit /b 0

:choose_port
for %%P in (3335 3334 3336 3000 8080) do (
  netstat -ano | findstr /C:":%%P " | findstr LISTENING >nul
  if errorlevel 1 (
    set "PORT=%%P"
    goto :eof
  )
)
set "PORT=3335"
goto :eof

:no_node
echo [ERRO] Node.js nao encontrado.
echo Instale em https://nodejs.org/
echo [%date% %time%] Node.js ausente >> "%LOG%"
pause
exit /b 1

:no_npm
echo [ERRO] npm nao encontrado.
echo Reinstale o Node.js.
echo [%date% %time%] npm ausente >> "%LOG%"
pause
exit /b 1

:npm_install_error
echo [ERRO] Falha ao instalar dependencias.
echo Veja o log: %LOG%
pause
exit /b 1

