# Comptes de demo pour la soutenance : 1 client, 1 prestataire, 2 demandes du client
# et 1 offre du prestataire sur chaque demande. Rien n'est accepte ni paye :
# l'acceptation, le paiement Stripe, les messages et la cloche se montrent en direct.
#
# Prerequis : Mongo (docker compose up -d) et le backend lances.
# Usage (PowerShell, depuis la racine du projet) :
#   .\scripts\seed-demo.ps1                 # backend sur http://localhost:8081
#   .\scripts\seed-demo.ps1 -Api http://localhost:8080
# Le script peut etre relance : il ne recree ni les comptes, ni les demandes, ni les offres existants.
param(
    [string]$Api = "http://localhost:8081"
)

$ErrorActionPreference = "Stop"
$Password = "Demo1234!"
$CustomerEmail = "client.demo@testhakni.tn"
$ProviderEmail = "prestataire.demo@testhakni.tn"

function Invoke-Api([string]$Method, [string]$Path, $Body = $null, [string]$Token = $null) {
    $headers = @{}
    if ($Token) { $headers["Authorization"] = "Bearer $Token" }
    $params = @{ Method = $Method; Uri = "$Api$Path"; Headers = $headers; ContentType = "application/json; charset=utf-8" }
    if ($null -ne $Body) { $params["Body"] = [System.Text.Encoding]::UTF8.GetBytes(($Body | ConvertTo-Json -Depth 5)) }
    try {
        return Invoke-RestMethod @params
    } catch {
        $status = $_.Exception.Response.StatusCode.value__
        $detail = $_.ErrorDetails.Message
        throw [System.Exception]::new("HTTP $status sur $Method $Path : $detail")
    }
}

function Get-Status($err) {
    if ($err.Exception.Message -match "HTTP (\d+)") { return [int]$Matches[1] } else { return 0 }
}

# Cree le compte, ou se connecte s'il existe deja (409)
function Get-Token([string]$Kind, [hashtable]$Body) {
    try {
        return (Invoke-Api POST "/api/auth/register/$Kind" $Body).accessToken
    } catch {
        if ((Get-Status $_) -ne 409) { throw }
        Write-Host "  compte deja existant, connexion"
        return (Invoke-Api POST "/api/auth/login" @{ email = $Body.email; password = $Body.password }).accessToken
    }
}

try { Invoke-Api GET "/api/health" | Out-Null } catch {
    Write-Host "Backend injoignable sur $Api. Lance-le d'abord (--server.port=8081)." -ForegroundColor Red
    exit 1
}

Write-Host "1/4 Compte client $CustomerEmail"
$customer = Get-Token "customer" @{
    email = $CustomerEmail; password = $Password; firstName = "Sarra"; lastName = "Ben Ali"
    phone = "+216 22 111 222"; city = "Tunis"
}

Write-Host "2/4 Compte prestataire $ProviderEmail"
$provider = Get-Token "provider" @{
    email = $ProviderEmail; password = $Password; firstName = "Karim"; lastName = "Trabelsi"
    phone = "+216 55 333 444"; city = "Tunis"; businessName = "Karim Services Maison"
    categories = @("PLOMBERIE", "ELECTRICITE")
}

$today = Get-Date
$demands = @(
    @{
        request = @{ title = "Fuite sous l'evier de la cuisine"; category = "PLOMBERIE"; city = "Tunis"
            description = "L'eau coule sous l'evier des qu'on ouvre le robinet, il faut changer le siphon."
            address = "12 rue de Marseille, Tunis"; budget = 90; preferredDate = $today.AddDays(3).ToString("yyyy-MM-dd") }
        offer = @{ price = 80; proposedDate = $today.AddDays(3).ToString("yyyy-MM-dd")
            description = "Remplacement du siphon et des joints, pieces comprises. Intervention en 1 heure." }
    },
    @{
        request = @{ title = "Prise electrique du salon en panne"; category = "ELECTRICITE"; city = "Tunis"
            description = "La prise du salon ne fonctionne plus et le disjoncteur saute parfois le soir."
            address = "12 rue de Marseille, Tunis"; budget = 70; preferredDate = $today.AddDays(4).ToString("yyyy-MM-dd") }
        offer = @{ price = 60; proposedDate = $today.AddDays(4).ToString("yyyy-MM-dd")
            description = "Diagnostic du circuit, remplacement de la prise et verification du disjoncteur." }
    }
)

Write-Host "3/4 Demandes du client"
$mine = @(Invoke-Api GET "/api/requests/mine?status=OPEN" $null $customer)
foreach ($d in $demands) {
    $existing = $mine | Where-Object { $_.title -eq $d.request.title } | Select-Object -First 1
    if ($existing) {
        $d.id = $existing.id
        Write-Host "  deja creee : $($d.request.title)"
    } else {
        $d.id = (Invoke-Api POST "/api/requests" $d.request $customer).id
        Write-Host "  creee : $($d.request.title)"
    }
}

Write-Host "4/4 Offres du prestataire"
foreach ($d in $demands) {
    try {
        Invoke-Api POST "/api/requests/$($d.id)/offers" $d.offer $provider | Out-Null
        Write-Host "  offre de $($d.offer.price) DT sur : $($d.request.title)"
    } catch {
        if ((Get-Status $_) -eq 409) { Write-Host "  offre deja faite sur : $($d.request.title)" } else { throw }
    }
}

Write-Host ""
Write-Host "Pret pour la demo :" -ForegroundColor Green
Write-Host "  Client       : $CustomerEmail / $Password"
Write-Host "  Prestataire  : $ProviderEmail / $Password"
