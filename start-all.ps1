# start-all.ps1 — Starts the logger backend, Angular frontend, and optionally the MCP bridge.
# Run from the project root:  .\start-all.ps1
# To also start the MCP bridge: .\start-all.ps1 -mcp

param(
    [switch]$mcp
)

$root = Split-Path -Parent $MyInvocation.MyCommand.Definition

# Install dependencies if needed
foreach ($project in @("logger-backend", "imdb-training-app", "mcp-imdb-server", "mcp-bridge")) {
    $dir = Join-Path $root $project
    if ((Test-Path $dir) -and -not (Test-Path (Join-Path $dir "node_modules"))) {
        Write-Host "Installing $project dependencies..." -ForegroundColor Cyan
        Push-Location $dir
        npm install
        Pop-Location
    }
}

Write-Host ""
Write-Host "Starting logger backend on http://localhost:3000 ..." -ForegroundColor Green
$backend = Start-Process -PassThru -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$root\logger-backend`" && npm start" -WindowStyle Normal

Start-Sleep -Seconds 2

$bridge = $null
if ($mcp) {
    Write-Host "Starting MCP bridge on http://localhost:3001 ..." -ForegroundColor Magenta
    $apiKey = (Select-String -Path "$root\imdb-training-app\src\environments\environment.development.ts" -Pattern "rapidApiKey:\s*'([^']+)'" | ForEach-Object { $_.Matches.Groups[1].Value })
    $bridge = Start-Process -PassThru -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$root\mcp-bridge`" && set RAPIDAPI_KEY=$apiKey && npm start" -WindowStyle Normal
    Start-Sleep -Seconds 3
}

Write-Host "Starting Angular frontend on http://localhost:4200 ..." -ForegroundColor Green
$frontend = Start-Process -PassThru -FilePath "cmd.exe" -ArgumentList "/c cd /d `"$root\imdb-training-app`" && npm start" -WindowStyle Normal

Write-Host ""
Write-Host "All servers starting in separate windows." -ForegroundColor Yellow
Write-Host "  Logger Backend:  http://localhost:3000" -ForegroundColor Cyan
if ($mcp) {
    Write-Host "  MCP Bridge:      http://localhost:3001" -ForegroundColor Magenta
}
Write-Host "  Angular Frontend: http://localhost:4200" -ForegroundColor Cyan
Write-Host ""
Write-Host "Press Enter here to stop all servers..." -ForegroundColor Yellow
Read-Host

# Clean up all processes
foreach ($proc in @($backend, $bridge, $frontend)) {
    if ($proc -and !$proc.HasExited) {
        Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue
        taskkill /PID $proc.Id /T /F 2>$null
    }
}
Write-Host "Servers stopped." -ForegroundColor Red
