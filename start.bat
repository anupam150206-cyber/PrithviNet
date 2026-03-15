@echo off
setlocal enabledelayedexpansion

echo.
echo ==============================================
echo  PrithviNet - Environmental Monitoring
echo  Starting Complete Project (Backend + Frontend)
echo ==============================================
echo.

cd /d "%~dp0"
set PROJECT_DIR=%CD%
set BACKEND_PORT=8000
set FRONTEND_PORT=5173
set BACKEND_URL=http://localhost:%BACKEND_PORT%/api/health
set FRONTEND_URL=http://localhost:%FRONTEND_PORT%

where python >nul 2>nul
if errorlevel 1 (
    echo ERROR: Python not found in PATH.
    exit /b 1
)

where npm >nul 2>nul
if errorlevel 1 (
    echo ERROR: npm not found in PATH.
    exit /b 1
)

echo [1/5] Checking currently running services...
set BACKEND_LISTENING=0
set FRONTEND_LISTENING=0
for /f "tokens=*" %%L in ('netstat -ano 2^>nul ^| findstr ":%BACKEND_PORT% " ^| findstr "LISTENING"') do set BACKEND_LISTENING=1
for /f "tokens=*" %%L in ('netstat -ano 2^>nul ^| findstr ":%FRONTEND_PORT% " ^| findstr "LISTENING"') do set FRONTEND_LISTENING=1

if "%BACKEND_LISTENING%"=="1" (
    echo     Backend already listening on port %BACKEND_PORT%.
) else (
    echo     Backend not running.
)

if "%FRONTEND_LISTENING%"=="1" (
    echo     Frontend already listening on port %FRONTEND_PORT%.
) else (
    echo     Frontend not running.
)

echo [2/5] Ensuring Python dependencies...
cd /d "%PROJECT_DIR%\backend"
python -m pip install -q -r requirements.txt
if !errorlevel! neq 0 (
    echo ERROR: Failed to install Python dependencies.
    exit /b 1
)

echo [3/5] Starting backend if needed...
if "%BACKEND_LISTENING%"=="0" (
    start "PrithviNet Backend" cmd /k "cd /d "%PROJECT_DIR%\backend" ^&^& python -m uvicorn app:app --host 0.0.0.0 --port %BACKEND_PORT%"
    timeout /t 3 /nobreak >nul
) else (
    echo     Skipping backend start.
)

echo [4/5] Ensuring Node.js dependencies...
cd /d "%PROJECT_DIR%\frontend-react"
if not exist "node_modules" (
    call npm install
    if !errorlevel! neq 0 (
        echo ERROR: Failed to install Node dependencies.
        exit /b 1
    )
) else (
    echo     Node modules already installed.
)

echo [5/5] Starting frontend if needed...
if "%FRONTEND_LISTENING%"=="0" (
    start "PrithviNet Frontend" cmd /k "cd /d "%PROJECT_DIR%\frontend-react" ^&^& npm run dev -- --host 0.0.0.0 --port %FRONTEND_PORT% --strictPort"
    timeout /t 3 /nobreak >nul
) else (
    echo     Skipping frontend start.
)

echo.
echo Waiting for services to come up...
set /a WAIT_COUNT=0
:wait_loop
set /a WAIT_COUNT+=1
set BACKEND_READY=0
set FRONTEND_READY=0
for /f "tokens=*" %%L in ('netstat -ano 2^>nul ^| findstr ":%BACKEND_PORT% " ^| findstr "LISTENING"') do set BACKEND_READY=1
for /f "tokens=*" %%L in ('netstat -ano 2^>nul ^| findstr ":%FRONTEND_PORT% " ^| findstr "LISTENING"') do set FRONTEND_READY=1

if "%BACKEND_READY%"=="1" if "%FRONTEND_READY%"=="1" goto services_ready
if %WAIT_COUNT% geq 15 goto services_timeout
timeout /t 1 /nobreak >nul
goto wait_loop

:services_ready
echo.
echo ==============================================
echo  PrithviNet is running.
echo ==============================================
echo  Frontend: %FRONTEND_URL%
echo  Backend API: http://localhost:%BACKEND_PORT%
echo  API Docs: http://localhost:%BACKEND_PORT%/docs
echo ==============================================
start "" "%FRONTEND_URL%"
exit /b 0

:services_timeout
echo.
echo WARNING: Service startup timed out.
echo Check the "PrithviNet Backend" and "PrithviNet Frontend" terminal windows.
echo Backend expected on port %BACKEND_PORT%, frontend expected on port %FRONTEND_PORT%.
exit /b 1
