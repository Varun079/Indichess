$services = @(
    "eureka-service",
    "user-service",
    "auth-service",
    "match-service",
    "api-gateway-service"
)

Write-Host "Starting Maven Build..."
mvn clean install -DskipTests
if ($LASTEXITCODE -ne 0) {
    Write-Error "Maven Build Failed."
    exit 1
}

foreach ($service in $services) {
    Write-Host "Starting $service..."
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd $service; mvn spring-boot:run"
    Start-Sleep -Seconds 10
}
Write-Host "All services started."
