$ErrorActionPreference = 'Stop'
$GW = 'http://localhost'
$RUN = [int][double]::Parse((Get-Date -UFormat %s))

function J($url,$method,$body,$token){
  $h = @{ 'Content-Type'='application/json' }
  if ($token) { $h['Authorization'] = "Bearer $token" }
  $args = @{ Uri=$url; Method=$method; Headers=$h }
  if ($body) { $args.Body = ($body | ConvertTo-Json -Compress -Depth 6) }
  return Invoke-RestMethod @args
}

Write-Host '[1/4] Login admin...' -ForegroundColor Cyan
$adminLogin = J "$GW/api/users/login" POST @{ email='admin@test.com'; password='admin123456' } $null
$adminToken = if ($adminLogin.access_token) { $adminLogin.access_token } else { $adminLogin.data.access_token }
Write-Host '  OK' -ForegroundColor Green

Write-Host '[2/4] Register customer demo...' -ForegroundColor Cyan
$custEmail = "customer@test.com"
try {
  $reg = J "$GW/api/users/register" POST @{ name='Khach Hang Demo'; email=$custEmail; password='customer123' } $null
  Write-Host "  Tao moi: $custEmail / customer123" -ForegroundColor Green
} catch {
  Write-Host "  Da ton tai: $custEmail / customer123 (skip)" -ForegroundColor Yellow
}

Write-Host '[3/4] Seed 12 products...' -ForegroundColor Cyan
$products = @(
  @{ name='iPhone 15 Pro Max 256GB'; price=34990000; category='electronics'; sku="IP15PM-$RUN"; description='Apple A17 Pro, titanium, 6.7"'; image_url='https://images.unsplash.com/photo-1696446702239-e8082db4ee0a?w=600'; stock=30 },
  @{ name='MacBook Air M3 13"'; price=28990000; category='electronics'; sku="MBA-M3-$RUN"; description='Apple M3, 8GB, 256GB SSD'; image_url='https://images.unsplash.com/photo-1611186871348-b1ce696e52c9?w=600'; stock=20 },
  @{ name='Samsung Galaxy S24 Ultra'; price=29990000; category='electronics'; sku="S24U-$RUN"; description='Snapdragon 8 Gen 3, 12GB RAM'; image_url='https://images.unsplash.com/photo-1610945265064-0e34e5519bbf?w=600'; stock=25 },
  @{ name='AirPods Pro 2'; price=5990000; category='electronics'; sku="APP2-$RUN"; description='ANC, MagSafe charging case'; image_url='https://images.unsplash.com/photo-1606841837239-c5a1a4a07af7?w=600'; stock=80 },
  @{ name='Logitech MX Master 3S'; price=2490000; category='accessories'; sku="MX3S-$RUN"; description='Chuot khong day cao cap'; image_url='https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=600'; stock=120 },
  @{ name='Keychron K2 Pro'; price=2890000; category='accessories'; sku="K2P-$RUN"; description='Ban phim co khong day hot-swap'; image_url='https://images.unsplash.com/photo-1587829741301-dc798b83add3?w=600'; stock=60 },
  @{ name='Dell UltraSharp U2723QE 27"'; price=15990000; category='electronics'; sku="U2723QE-$RUN"; description='4K USB-C hub monitor'; image_url='https://images.unsplash.com/photo-1527443224154-c4a3942d3acf?w=600'; stock=15 },
  @{ name='Sony WH-1000XM5'; price=7990000; category='electronics'; sku="WH1000XM5-$RUN"; description='Tai nghe chong on hang dau'; image_url='https://images.unsplash.com/photo-1583394838336-acd977736f90?w=600'; stock=40 },
  @{ name='Nintendo Switch OLED'; price=8490000; category='gaming'; sku="NSO-$RUN"; description='May choi game cam tay'; image_url='https://images.unsplash.com/photo-1612036782180-6f0b6cd846fe?w=600'; stock=18 },
  @{ name='Kindle Paperwhite 11'; price=3490000; category='books'; sku="KPW11-$RUN"; description='Doc sach man hinh 6.8"'; image_url='https://images.unsplash.com/photo-1592434134753-a70baf7979d5?w=600'; stock=50 },
  @{ name='Anker 737 Power Bank 24000mAh'; price=2790000; category='accessories'; sku="ANK737-$RUN"; description='140W sac nhanh laptop'; image_url='https://images.unsplash.com/photo-1609091839311-d5365f9ff1c5?w=600'; stock=100 },
  @{ name='GoPro Hero 12 Black'; price=11490000; category='electronics'; sku="GP12-$RUN"; description='5.3K action camera'; image_url='https://images.unsplash.com/photo-1502920917128-1aa500764cbd?w=600'; stock=22 }
)

$count = 0
foreach ($p in $products) {
  $stock = $p.stock
  $body = $p.Clone(); $body.Remove('stock')
  try {
    $resp = J "$GW/api/products" POST $body $adminToken
    $prodId = if ($resp.id) { $resp.id } else { $resp.data.id }
    J "$GW/api/inventory/$prodId" PUT @{ quantity=$stock; product_name=$p.name } $adminToken | Out-Null
    Write-Host ("  + [{0,2}] {1} (id={2}, stock={3})" -f (++$count), $p.name, $prodId, $stock) -ForegroundColor Green
  } catch {
    Write-Host ("  X {0}: {1}" -f $p.name, $_.Exception.Message) -ForegroundColor Red
  }
}

Write-Host '[4/4] Done!' -ForegroundColor Cyan
Write-Host ''
Write-Host 'Test accounts:' -ForegroundColor Magenta
Write-Host '  Admin:    admin@test.com / admin123456'
Write-Host '  Customer: customer@test.com / customer123'
Write-Host ''
Write-Host "Open: http://localhost:5175"
