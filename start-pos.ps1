Write-Host "EatOver Cafe POS - Starting..." -ForegroundColor Cyan

$env:JAVA_HOME      = 'C:\Program Files\Eclipse Adoptium\jdk-11.0.33.10001-hotspot'
$env:DB_URL         = 'jdbc:mysql://localhost:3306/restuarant'
$env:DB_USER        = 'restuarant_app'
$env:DB_PASS        = 'Resto#App_2026!x'
$env:ADMIN_USERNAME = 'admin'
$env:ADMIN_PASSWORD = 'Wow#Admin_2026!kitchen'
$env:COMPANY_NAME   = 'WOW KITCHEN'

$tomcat = "d:\Restaurant-Billing-Management-system-main\runtime\x\apache-tomcat-9.0.87"
Write-Host "[1/3] Starting Java backend..." -ForegroundColor Yellow
Start-Process "cmd.exe" -ArgumentList "/c `"$tomcat\bin\catalina.bat`" run" -WorkingDirectory $tomcat -WindowStyle Minimized

for ($i=0; $i -lt 30; $i++) {
    Start-Sleep 2
    try { if ((Invoke-WebRequest 'http://localhost:8080/RestuarantBilling/login' -UseBasicParsing -TimeoutSec 3).StatusCode -eq 200) { break } } catch {}
}
Write-Host "[1/3] Java backend ready" -ForegroundColor Green

Write-Host "[2/3] Starting React POS..." -ForegroundColor Yellow
$env:BROWSER = 'none'; $env:PORT = '3000'; $env:DANGEROUSLY_DISABLE_HOST_CHECK = 'true'
Start-Process "cmd.exe" -ArgumentList "/c npx react-scripts start" -WorkingDirectory "d:\eat-over-pos" -WindowStyle Minimized
Start-Sleep 15
Write-Host "[2/3] React POS starting" -ForegroundColor Green

Write-Host "[3/3] Starting ngrok..." -ForegroundColor Yellow
Start-Process "ngrok" -ArgumentList "http 3000" -WindowStyle Minimized
Start-Sleep 5

try { $url = (Invoke-RestMethod 'http://localhost:4040/api/tunnels').tunnels | Where-Object {$_.proto -eq 'https'} | Select-Object -ExpandProperty public_url }
catch { $url = "https://hangout-impromptu-ladylike.ngrok-free.dev" }

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  EatOver Cafe POS is RUNNING" -ForegroundColor Green
Write-Host ""
Write-Host "  Local:   http://localhost:3000"
Write-Host "  Network: http://192.168.2.12:3000"
Write-Host "  Public:  $url" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Read-Host "Press ENTER to open browser"
Start-Process "http://localhost:3000"
