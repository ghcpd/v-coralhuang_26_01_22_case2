@echo off
REM ============================================================================
REM AI Document Intelligence Platform - Startup Script
REM Automatically installs dependencies and starts the development server
REM ============================================================================

echo.
echo ========================================
echo  AI Document Intelligence Platform
echo ========================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    echo.
    pause
    exit /b 1
)

echo [INFO] Node.js found: 
node --version
echo.

REM Check if npm is installed
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [ERROR] npm is not installed or not in PATH
    echo.
    pause
    exit /b 1
)

echo [INFO] npm found:
npm --version
echo.

REM Check if node_modules exists
if not exist "node_modules\" (
    echo [STEP 1/3] Installing dependencies...
    echo This may take a few minutes on first run...
    echo.
    call npm install
    if %ERRORLEVEL% NEQ 0 (
        echo [ERROR] Failed to install dependencies
        echo.
        pause
        exit /b 1
    )
    echo.
    echo [SUCCESS] Dependencies installed successfully
    echo.
) else (
    echo [STEP 1/3] Dependencies already installed (skipping)
    echo.
)

echo [STEP 2/3] Starting development server...
echo The application will open automatically in your browser
echo.
echo Server will run on: http://localhost:3000
echo.
echo Press Ctrl+C to stop the server
echo.

REM Start the development server
echo [STEP 3/3] Launching application...
echo.
call npm run dev

REM If server stops
echo.
echo [INFO] Development server stopped
pause
