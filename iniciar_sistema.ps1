from .usuario import Usercal
Write-Host "SISTEMA APPLICATICS - INICIANDO" -ForegroundColor Cyan
Write-Host ""

Set-Location "C:\Users\Marco\Documents\applicatics"

Write-Host "Verificando Docker..." -ForegroundColor Yellow
$dockerOk = $false
try {
    $null = docker info 2>$null
    $dockerOk = $true
} catch {
    $dockerOk = $false
}

if (-not $dockerOk) {
    Write-Host "Docker no esta corriendo. Abre Docker Desktop primero." -ForegroundColor Red
    exit 1
}
Write-Host "Docker esta corriendo" -ForegroundColor Green

Write-Host ""
Write-Host "Iniciando contenedores..." -ForegroundColor Yellow
docker compose up -d

Write-Host ""
Write-Host "Esperando servicios (10 segundos)..." -ForegroundColor Yellow
Start-Sleep -Seconds 10

Write-Host ""
Write-Host "Estado de los contenedores:" -ForegroundColor Yellow
docker compose ps

Write-Host ""
Write-Host "Verificando backend..." -ForegroundColor Yellow
$backendOk = $false
try {
    $res = Invoke-RestMethod -Uri "http://localhost:8000/health" -TimeoutSec 5
    $backendOk = $true
} catch {
    $backendOk = $false
}

if ($backendOk) {
    Write-Host "Backend activo en http://localhost:8000" -ForegroundColor Green
} else {
    Write-Host "Backend aun iniciando, espera unos segundos mas" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "======================================" -ForegroundColor Green
Write-Host "  SISTEMA LISTO PARA USAR" -ForegroundColor Green
Write-Host "  Frontend : http://localhost" -ForegroundColor Green
Write-Host "  Backend  : http://localhost:8000" -ForegroundColor Green
Write-Host "  Swagger  : http://localhost:8000/docs" -ForegroundColor Green
Write-Host "  Usuario  : admin@applicatics.com" -ForegroundColor Green
Write-Host "  Password : Admin1234*" -ForegroundColor Green
Write-Host "======================================" -ForegroundColor Green
Write-Host ""