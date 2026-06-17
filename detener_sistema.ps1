Write-Host ""
Write-Host "Deteniendo Sistema Applicatics..." -ForegroundColor Yellow
Set-Location "C:\Users\Marco\Documents\applicatics"
docker compose down
Write-Host "Sistema detenido correctamente" -ForegroundColor Green
Write-Host ""