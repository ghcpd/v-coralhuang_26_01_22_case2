@echo off
SETLOCAL EnableDelayedExpansion

:: ============================================================================
:: AI Document Intelligence Platform - Startup Script
:: ============================================================================

echo.
echo ============================================================================
echo    AI Document Intelligence ^& Insight Analysis Platform
echo    Startup Script v1.0
echo ============================================================================
echo.

:: Set the working directory to the script location
cd /d "%~dp0"
echo [INFO] Working directory: %CD%

:: Check if Node.js is installed
echo.
echo [STEP 1/4] Checking Node.js installation...
where node >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo [ERROR] Please install Node.js from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: Display Node.js version
for /f "tokens=*" %%i in ('node --version') do set NODE_VERSION=%%i
echo [OK] Node.js found: %NODE_VERSION%

:: Check if npm is installed
where npm >nul 2>&1
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm is not installed or not in PATH.
    echo [ERROR] Please reinstall Node.js from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

:: Display npm version
for /f "tokens=*" %%i in ('npm --version') do set NPM_VERSION=%%i
echo [OK] npm found: v%NPM_VERSION%

:: Check if node_modules exists, if not install dependencies
echo.
echo [STEP 2/4] Checking dependencies...
if not exist "node_modules\" (
    echo [INFO] node_modules not found. Installing dependencies...
    echo [INFO] This may take a few minutes on first run...
    echo.
    
    npm install
    
    if %ERRORLEVEL% NEQ 0 (
        echo.
        echo [ERROR] Failed to install dependencies.
        echo [ERROR] Please check your internet connection and try again.
        echo.
        pause
        exit /b 1
    )
    
    echo.
    echo [OK] Dependencies installed successfully!
) else (
    echo [OK] Dependencies already installed.
    
    :: Check if package.json has changed (optional reinstall)
    echo [INFO] Verifying dependency integrity...
    npm ls --depth=0 >nul 2>&1
    if %ERRORLEVEL% NEQ 0 (
        echo [WARN] Some dependencies may be missing. Reinstalling...
        npm install
    )
)

:: Verify key dependencies exist
echo.
echo [STEP 3/4] Verifying required packages...
if not exist "node_modules\react\" (
    echo [ERROR] React not found. Running npm install...
    npm install
)
if not exist "node_modules\typescript\" (
    echo [ERROR] TypeScript not found. Running npm install...
    npm install
)
echo [OK] All required packages verified.

:: Start the development server
echo.
echo [STEP 4/4] Starting development server...
echo.
echo ============================================================================
echo    Server starting on http://localhost:3000
echo    The browser will open automatically.
echo    Press Ctrl+C to stop the server.
echo ============================================================================
echo.

:: Set environment variable to automatically open browser
set BROWSER=true

:: Start the React development server
npm start

:: Handle exit
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Development server exited with an error.
    echo [ERROR] Check the console output above for details.
    echo.
    pause
    exit /b 1
)

ENDLOCAL
