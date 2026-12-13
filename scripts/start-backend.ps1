# Lance le backend (Java 21, port 8081) avec le paiement Stripe en mode test.
# Usage, depuis le dossier testhakni :   .\scripts\start-backend.ps1
# - La cle secrete Stripe (sk_test_...) est demandee si STRIPE_SECRET_KEY n'est pas deja definie.
#   Elle reste dans cette fenetre seulement (rien n'est ecrit sur le disque).
# - Le secret du webhook est lu automatiquement depuis la Stripe CLI (stripe listen --print-secret).
#   Dans un autre terminal :
#   stripe listen --events checkout.session.completed,checkout.session.async_payment_succeeded,checkout.session.async_payment_failed,checkout.session.expired --forward-to localhost:8081/api/payments/stripe/webhook
param([int]$Port = 8081)

$root = Split-Path -Parent $PSScriptRoot
. (Join-Path $PSScriptRoot "java21.ps1") | Out-Null

# Le compte Stripe n'accepte pas le dinar (TND) : on encaisse l'equivalent en euros (1 EUR = 3.4 DT, modifiable).
if (-not $env:STRIPE_CURRENCY) { $env:STRIPE_CURRENCY = "eur" }
if (-not $env:STRIPE_TND_RATE) { $env:STRIPE_TND_RATE = "3.4" }

if (-not $env:STRIPE_SECRET_KEY) {
    $secure = Read-Host "Cle secrete Stripe de test (sk_test_...)" -AsSecureString
    $env:STRIPE_SECRET_KEY = [Runtime.InteropServices.Marshal]::PtrToStringAuto(
        [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}
if (-not $env:STRIPE_WEBHOOK_SECRET) {
    $whsec = (stripe listen --print-secret 2>$null | Select-Object -Last 1)
    if ($whsec -like "whsec_*") {
        $env:STRIPE_WEBHOOK_SECRET = $whsec.Trim()
        Write-Host "Secret du webhook recupere depuis la Stripe CLI." -ForegroundColor Green
    } else {
        Write-Host "Stripe CLI non connectee : lance 'stripe login' puis relance ce script." -ForegroundColor Yellow
    }
}

Set-Location (Join-Path $root "backend")
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.arguments=--server.port=$Port"
