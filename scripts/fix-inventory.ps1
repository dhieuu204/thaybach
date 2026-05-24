$ErrorActionPreference = 'Stop'
$GW = 'http://localhost'

$adminToken = (Invoke-RestMethod -Uri "$GW/api/users/login" -Method POST -ContentType 'application/json' -Body '{"email":"admin@test.com","password":"admin123456"}').access_token

$products = (Invoke-RestMethod -Uri "$GW/api/products?page_size=100").items
$invList = @(Invoke-RestMethod -Uri "$GW/api/inventory")
$invIds = @{}
foreach ($i in $invList) { if ($null -ne $i.product_id) { $invIds["$($i.product_id)"] = $true } }

$defaultStock = 50
$fixed = 0
foreach ($p in $products) {
  if (-not $invIds.ContainsKey("$($p.id)")) {
    $body = @{ quantity=$defaultStock; product_name=$p.name } | ConvertTo-Json -Compress
    Invoke-RestMethod -Uri "$GW/api/inventory/$($p.id)" -Method PUT -ContentType 'application/json' `
      -Headers @{ Authorization = "Bearer $adminToken" } -Body $body | Out-Null
    Write-Host ("  + id={0} {1} -> stock={2}" -f $p.id, $p.name, $defaultStock) -ForegroundColor Green
    $fixed++
  }
}
Write-Host ""
Write-Host "Fixed $fixed product(s) without inventory." -ForegroundColor Cyan
