@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "COMPOSE=docker compose --project-name road-fury-local --env-file .env.example -f compose.local.yaml"
if not defined ROAD_FURY_LOCAL_PORT set "ROAD_FURY_LOCAL_PORT=18080"
if /i "%~1"=="help" goto help
if /i "%~1"=="/?" goto help
where docker >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Install Docker Desktop and Docker Compose v2 first.
    goto fail
)
docker info >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Start Docker Desktop with Linux containers enabled.
    goto fail
)
docker compose version >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Docker Compose v2 is required.
    goto fail
)
if /i "%~1"=="stop" goto stop
if /i "%~1"=="logs" goto logs
if /i "%~1"=="status" goto status
if not "%~1"=="" if /i not "%~1"=="start" goto usage_error
where powershell.exe >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Windows PowerShell is required for the health check.
    goto fail
)
powershell.exe -NoProfile -Command "$p=0; if (-not [int]::TryParse($env:ROAD_FURY_LOCAL_PORT,[ref]$p) -or $p -lt 1 -or $p -gt 65535) { exit 1 }"
if errorlevel 1 (
    echo [ERROR] ROAD_FURY_LOCAL_PORT must be an integer from 1 to 65535.
    goto fail
)
echo [1/3] Validating local Compose configuration...
%COMPOSE% config --quiet
if errorlevel 1 goto fail
echo [2/3] Building and starting the complete game...
%COMPOSE% up -d --build --wait --wait-timeout 120
if errorlevel 1 goto service_fail
echo [3/3] Checking HTTP health endpoint...
powershell.exe -NoProfile -Command "try { $r=Invoke-RestMethod -Uri ('http://127.0.0.1:'+ $env:ROAD_FURY_LOCAL_PORT + '/healthz') -TimeoutSec 5; if ($r.ok -ne $true -or $r.version -ne '13.6-RC1' -or $r.protocol -ne 6) { throw 'Unexpected game version or protocol' }; $r | ConvertTo-Json -Compress } catch { Write-Error $_; exit 1 }"
if errorlevel 1 goto service_fail
echo [OK] Game: http://127.0.0.1:%ROAD_FURY_LOCAL_PORT%/
echo Local cloud saves: road-fury-local-saves (preserved).
echo Use deploy.bat logs / status / stop for maintenance.
start "" "http://127.0.0.1:%ROAD_FURY_LOCAL_PORT%/"
goto ok
:stop
%COMPOSE% stop
if errorlevel 1 goto fail
echo [OK] Stopped local game. Save volume retained.
goto ok
:logs
%COMPOSE% logs -f --tail=80 game
if errorlevel 1 goto fail
goto ok
:status
%COMPOSE% ps
if errorlevel 1 goto fail
goto ok
:service_fail
%COMPOSE% ps
%COMPOSE% logs --tail=80 game
echo [ERROR] Startup or health check failed. Check the logs above.
goto fail
:usage_error
echo [ERROR] Unknown command.
echo Usage: deploy.bat [start^|stop^|logs^|status^|help]
goto fail
:help
echo Usage: deploy.bat [start^|stop^|logs^|status^|help]
echo Default port: 18080. Set ROAD_FURY_LOCAL_PORT before running to change it.
echo Docker Desktop with Linux containers and recent Compose v2 required.
goto ok
:fail
if not defined CI pause
popd
exit /b 1
:ok
popd
exit /b 0
