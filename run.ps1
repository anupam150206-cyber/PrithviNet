# PrithviNet - Full Stack Launcher
# Usage: powershell -ExecutionPolicy Bypass -File run.ps1

$ProjectDir  = Split-Path -Parent $MyInvocation.MyCommand.Path
$BackendDir  = Join-Path $ProjectDir "backend"
$FrontendDir = Join-Path $ProjectDir "frontend-react"
$BackendPort  = 8000
$FrontendPort = 5173

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host "   PrithviNet - Environmental Monitor" -ForegroundColor Cyan
Write-Host "   Full Stack Launcher" -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

function Test-Port($port) {
    return ($null -ne (Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue))
}

function Clear-Port($port) {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    if ($conns) {
        $ownedPids = $conns | Select-Object -ExpandProperty OwningProcess | Sort-Object -Unique
        foreach ($p in $ownedPids) {
            Stop-Process -Id $p -Force -ErrorAction SilentlyContinue
        }
        Start-Sleep -Milliseconds 600
        Write-Host "   Cleared port $port" -ForegroundColor Gray
    }
}

# --- Step 1: Free ports ---
Write-Host "[1/5] Freeing ports $BackendPort and $FrontendPort..." -ForegroundColor Yellow
Clear-Port $BackendPort
Clear-Port $FrontendPort

# --- Step 2: Python dependencies ---
Write-Host "[2/5] Installing Python dependencies..." -ForegroundColor Yellow
if (-not (Get-Command python -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: python not found in PATH. Install Python 3.9+ and retry." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Push-Location $BackendDir
$out = python -m pip install -q -r requirements.txt 2>&1
if ($LASTEXITCODE -ne 0) {
    Write-Host "ERROR: pip install failed:" -ForegroundColor Red
    Write-Host ($out | Out-String)
    Pop-Location
    Read-Host "Press Enter to exit"
    exit 1
}
Write-Host "   Python deps ready." -ForegroundColor Gray
Pop-Location

# --- Step 3: Launch backend in new window ---
Write-Host "[3/5] Starting backend on port $BackendPort..." -ForegroundColor Yellow
$backendCmd = "Set-Location `"$BackendDir`"; Write-Host 'Backend starting...' -ForegroundColor Cyan; python -m uvicorn app:app --host 0.0.0.0 --port $BackendPort; Read-Host 'Press Enter to close'"
Start-Process powershell -ArgumentList @("-NoExit", "-Command", $backendCmd)

# --- Step 4: Node dependencies ---
Write-Host "[4/5] Checking Node.js dependencies..." -ForegroundColor Yellow
if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
    Write-Host "ERROR: npm not found in PATH. Install Node.js and retry." -ForegroundColor Red
    Read-Host "Press Enter to exit"
    exit 1
}
Push-Location $FrontendDir
if (-not (Test-Path "node_modules")) {
    Write-Host "   Installing npm packages (first run, may take a minute)..." -ForegroundColor Gray
    npm install --silent
    if ($LASTEXITCODE -ne 0) {
        Write-Host "ERROR: npm install failed." -ForegroundColor Red
        Pop-Location
        Read-Host "Press Enter to exit"
        exit 1
    }
}
Write-Host "   Node deps ready." -ForegroundColor Gray
Pop-Location

# --- Step 5: Launch frontend in new window ---
Write-Host "[5/5] Starting frontend on port $FrontendPort..." -ForegroundColor Yellow
$frontendCmd = "Set-Location `"$FrontendDir`"; Write-Host 'Frontend starting...' -ForegroundColor Cyan; npm run dev -- --host 0.0.0.0 --port $FrontendPort; Read-Host 'Press Enter to close'"
Start-Process powershell -ArgumentList @("-NoExit", "-Command", $frontendCmd)

# --- Wait for both services ---
Write-Host ""
Write-Host "Waiting for services..." -ForegroundColor Yellow
$maxWait = 60
$elapsed = 0
while ($elapsed -lt $maxWait) {
    $bReady = Test-Port $BackendPort
    $fReady = Test-Port $FrontendPort
    if ($bReady -and $fReady) { break }
    $bText = if ($bReady) { "Backend OK" } else { "Backend..." }
    $fText = if ($fReady) { "Frontend OK" } else { "Frontend..." }
    Write-Host "`r  [$elapsed/$maxWait]  $bText   $fText     " -NoNewline
    Start-Sleep -Seconds 1
    $elapsed++
}
Write-Host ""

# --- Result ---
$bOk = Test-Port $BackendPort
$fOk = Test-Port $FrontendPort

if ($bOk -and $fOk) {
    Write-Host ""
    Write-Host "=========================================" -ForegroundColor Green
    Write-Host "   PrithviNet is running!" -ForegroundColor Green
    Write-Host "   Frontend : http://localhost:$FrontendPort" -ForegroundColor White
    Write-Host "   Backend  : http://localhost:$BackendPort" -ForegroundColor White
    Write-Host "   API Docs : http://localhost:$BackendPort/docs" -ForegroundColor White
    Write-Host "=========================================" -ForegroundColor Green
    Write-Host ""
    Start-Process "http://localhost:$FrontendPort"
} else {
    Write-Host ""
    Write-Host "Services did not start in time:" -ForegroundColor Red
    Write-Host ("  Backend  port $BackendPort : " + $(if ($bOk) { "OK" } else { "NOT READY" })) -ForegroundColor $(if ($bOk) { "Green" } else { "Red" })
    Write-Host ("  Frontend port $FrontendPort : " + $(if ($fOk) { "OK" } else { "NOT READY" })) -ForegroundColor $(if ($fOk) { "Green" } else { "Red" })
    Write-Host "  Check the terminal windows that opened for error details." -ForegroundColor Yellow
    Read-Host "Press Enter to exit"
    exit 1
}
