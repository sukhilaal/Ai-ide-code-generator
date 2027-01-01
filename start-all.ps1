# Starts the API Gateway, all 6 backend microservices, and the Vite frontend in separate PowerShell windows.
$root = $PSScriptRoot

$services = @(
  @{ Name = "Gateway :8000";  Dir = "$root\backend\gateway" },
  @{ Name = "Auth :8001";     Dir = "$root\backend\services\auth" },
  @{ Name = "Project :8002";  Dir = "$root\backend\services\project" },
  @{ Name = "File :8003";     Dir = "$root\backend\services\file" },
  @{ Name = "AI :8004";       Dir = "$root\backend\services\ai" },
  @{ Name = "Terminal :8005"; Dir = "$root\backend\services\terminal" },
  @{ Name = "Payment :8006";  Dir = "$root\backend\services\payment" },
  @{ Name = "Frontend :5173"; Dir = "$root\frontend" }
)

foreach ($svc in $services) {
  Start-Process powershell -ArgumentList "-NoExit", "-Command", "Write-Host '=== $($svc.Name) ===' -ForegroundColor Cyan; Set-Location '$($svc.Dir)'; npm run dev"
}

Write-Host "Started all 8 processes! Open http://localhost:5173 in your browser." -ForegroundColor Green
