# ============================================================================
# AI Document Intelligence Platform - PowerShell Startup Script
# Automatically installs dependencies and starts the development server
# ============================================================================

Write-Host ""
Write-Host "========================================" -ForegroundColor Cyan
Write-Host " AI Document Intelligence Platform" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Check if Node.js is installed
try {
    $nodeVersion = node --version
    Write-Host "[INFO] Node.js found: $nodeVersion" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "[ERROR] Node.js is not installed or not in PATH" -ForegroundColor Red
    Write-Host "Please install Node.js from https://nodejs.org/" -ForegroundColor Yellow
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

# Check if npm is installed
try {
    $npmVersion = npm --version
    Write-Host "[INFO] npm found: $npmVersion" -ForegroundColor Green
    Write-Host ""
} catch {
    Write-Host "[ERROR] npm is not installed or not in PATH" -ForegroundColor Red
    Write-Host ""
    Read-Host "Press Enter to exit"
    exit 1
}

# Check if node_modules exists
if (-Not (Test-Path "node_modules")) {
    Write-Host "[STEP 1/3] Installing dependencies..." -ForegroundColor Yellow
    Write-Host "This may take a few minutes on first run..." -ForegroundColor Gray
    Write-Host ""
    
    npm install
    
    if ($LASTEXITCODE -ne 0) {
        Write-Host ""
        Write-Host "[ERROR] Failed to install dependencies" -ForegroundColor Red
        Write-Host ""
        Read-Host "Press Enter to exit"
        exit 1
    }
    
    Write-Host ""
    Write-Host "[SUCCESS] Dependencies installed successfully" -ForegroundColor Green
    Write-Host ""
} else {
    Write-Host "[STEP 1/3] Dependencies already installed (skipping)" -ForegroundColor Gray
    Write-Host ""
}

Write-Host "[STEP 2/3] Starting development server..." -ForegroundColor Yellow
Write-Host "The application will open automatically in your browser" -ForegroundColor Gray
Write-Host ""
Write-Host "Server will run on: http://localhost:3000" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Ctrl+C to stop the server" -ForegroundColor Gray
Write-Host ""

# Start the development server
Write-Host "[STEP 3/3] Launching application..." -ForegroundColor Yellow
Write-Host ""

npm run dev

# If server stops
Write-Host ""
Write-Host "[INFO] Development server stopped" -ForegroundColor Gray
Read-Host "Press Enter to exit"
