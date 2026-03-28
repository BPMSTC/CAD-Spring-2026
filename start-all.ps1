# start-all.ps1 — Starts both the logger backend and Angular frontend.
# Run from the project root:  .\start-all.ps1

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Install dependencies if needed
if (-not (Test-Path "$root\logger-backend\node_modules")) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Cyan
    Push-Location "$root\logger-backend"
    npm install
    Pop-Location
}
if (-not (Test-Path "$root\imdb-training-app\node_modules")) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
    Push-Location "$root\imdb-training-app"
    npm install
    Pop-Location
}

Write-Host ""
Write-Host "Starting logger backend on http://localhost:3000 ..." -ForegroundColor Green
$backend = Start-Process -PassThru -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$root\logger-backend`" && npm start" -WindowStyle Normal

Start-Sleep -Seconds 2

Write-Host "Starting Angular frontend on http://localhost:4200 ..." -ForegroundColor Green
$frontend = Start-Process -PassThru -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$root\imdb-training-app`" && npm start" -WindowStyle Normal

Write-Host ""
Write-Host "Both servers starting in separate windows." -ForegroundColor Yellow
Write-Host "  Backend:  http://localhost:3000" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:4200" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Enter here to stop both servers..." -ForegroundColor Yellow
Read-Host

# Clean up both processes and their child trees
if ($backend -and !$backend.HasExited) {
    Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue
    taskkill /PID $backend.Id /T /F 2>$null
}
if ($frontend -and !$frontend.HasExited) {
    Stop-Process -Id $frontend.Id -Force -ErrorAction SilentlyContinue
    taskkill /PID $frontend.Id /T /F 2>$null
}
Write-Host "Servers stopped." -ForegroundColor Red
