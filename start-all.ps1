# start-all.ps1 — Starts both the logger backend and Angular frontend.
# Run from the project root:  .\start-all.ps1

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Install dependencies if needed
if (-not (Test-Path "$root\logger-backend\node_modules")) {
    Write-Host "Installing backend dependencies..." -ForegroundColor Cyan
    npm install --prefix "$root\logger-backend"
}
if (-not (Test-Path "$root\imdb-training-app\node_modules")) {
    Write-Host "Installing frontend dependencies..." -ForegroundColor Cyan
    npm install --prefix "$root\imdb-training-app"
}

Write-Host ""
Write-Host "Starting logger backend on http://localhost:3000 ..." -ForegroundColor Green
$backend = Start-Process -PassThru -NoNewWindow -FilePath "npm" -ArgumentList "start","--prefix","$root\logger-backend"

Start-Sleep -Seconds 2

Write-Host "Starting Angular frontend on http://localhost:4200 ..." -ForegroundColor Green
$frontend = Start-Process -PassThru -NoNewWindow -FilePath "npm" -ArgumentList "start","--prefix","$root\imdb-training-app"

Write-Host ""
Write-Host "Both servers starting. Press Ctrl+C to stop." -ForegroundColor Yellow
Write-Host "  Backend:  http://localhost:3000" -ForegroundColor Cyan
Write-Host "  Frontend: http://localhost:4200" -ForegroundColor Cyan
Write-Host ""

try {
    Wait-Process -Id $backend.Id, $frontend.Id
} finally {
    # Clean up both processes when the script exits
    if (!$backend.HasExited)  { Stop-Process -Id $backend.Id  -Force -ErrorAction SilentlyContinue }
    if (!$frontend.HasExited) { Stop-Process -Id $frontend.Id -Force -ErrorAction SilentlyContinue }
    Write-Host "Servers stopped." -ForegroundColor Red
}
