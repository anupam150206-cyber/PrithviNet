#!/usr/bin/env powershell
# PrithviNet - Complete Startup Script
# Runs backend (FastAPI) + frontend (Vite) with a single command

$ErrorActionPreference = "Continue"
$ProjectDir = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "`n" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " PrithviNet - Environmental Monitoring" -ForegroundColor Cyan
Write-Host " Starting Complete Project Setup" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "`n"

# Step 1: Kill existing processes
Write-Host "[1/6] Cleaning up existing processes..." -ForegroundColor Yellow
Get-Process | Where-Object { $_.ProcessName -match "python|node" } | ForEach-Object {
    try {
        if ($_.CommandLine -match "8000|5173") {
            Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue
            Write-Host "  ✓ Killed $($_.ProcessName) (PID: $($_.Id))"
        }
    } catch {}
}
Start-Sleep -Seconds 1

# Step 2: Install Python Dependencies
Write-Host "[2/6] Installing Python dependencies..." -ForegroundColor Yellow
$BackendDir = Join-Path $ProjectDir "backend"
Set-Location $BackendDir
Write-Host "  Location: $BackendDir"
$PythonInstall = python -m pip install -q -r requirements.txt 2>&1
if ($LASTEXITCODE -eq 0) {
    Write-Host "  ✓ Python dependencies installed" -ForegroundColor Green
} else {
    Write-Host "  ✗ Error installing Python dependencies" -ForegroundColor Red
    Write-Host $PythonInstall
    exit 1
}

# Step 3: Start Backend
Write-Host "[3/6] Starting FastAPI backend (port 8000)..." -ForegroundColor Yellow
$BackendCmd = "cd '$BackendDir' && python -m uvicorn app:app --host 0.0.0.0 --port 8000 --reload"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $BackendCmd -WindowStyle Normal
Write-Host "  ✓ Backend window opened (loading...)" -ForegroundColor Green
Start-Sleep -Seconds 3

# Step 4: Install Node Dependencies
Write-Host "[4/6] Installing Node.js dependencies..." -ForegroundColor Yellow
$FrontendDir = Join-Path $ProjectDir "frontend-react"
Set-Location $FrontendDir
Write-Host "  Location: $FrontendDir"

if (-not (Test-Path (Join-Path $FrontendDir "node_modules"))) {
    Write-Host "  Installing npm packages (this may take a minute)..."
    $NpmInstall = npm install 2>&1
    if ($LASTEXITCODE -eq 0) {
        Write-Host "  ✓ Node dependencies installed" -ForegroundColor Green
    } else {
        Write-Host "  ✗ Error installing Node dependencies" -ForegroundColor Red
        Write-Host $NpmInstall
        exit 1
    }
} else {
    Write-Host "  ✓ Node modules already present" -ForegroundColor Green
}

# Step 5: Start Frontend
Write-Host "[5/6] Starting Vite frontend (port 5173)..." -ForegroundColor Yellow
$FrontendCmd = "cd '$FrontendDir' && npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $FrontendCmd -WindowStyle Normal
Write-Host "  ✓ Frontend window opened (loading...)" -ForegroundColor Green
Start-Sleep -Seconds 2

# Step 6: Open Browser
Write-Host "[6/6] Opening browser..." -ForegroundColor Yellow
Start-Sleep -Seconds 2
Start-Process "http://localhost:5173"
Write-Host "  ✓ Browser opened to http://localhost:5173" -ForegroundColor Green

# Summary
Write-Host "`n" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " ✓ PrithviNet is Running!" -ForegroundColor Green
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host " Frontend:   http://localhost:5173" -ForegroundColor Cyan
Write-Host " Backend:    http://localhost:8000" -ForegroundColor Cyan
Write-Host " API Docs:   http://localhost:8000/docs" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "`nTwo new terminal windows have opened:" -ForegroundColor Yellow
Write-Host "  1. Backend (FastAPI) - port 8000" -ForegroundColor Gray
Write-Host "  2. Frontend (Vite) - port 5173" -ForegroundColor Gray
Write-Host "`nClose either window when you're done. All servers will shut down." -ForegroundColor Gray
Write-Host "`n"

Read-Host "Press Enter to close this launcher window (servers will continue running)"
