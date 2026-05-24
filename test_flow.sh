#!/usr/bin/env bash
set -euo pipefail

GW="${GW:-http://localhost:80}"
ADMIN_EMAIL="${ADMIN_EMAIL:-admin@test.com}"
ADMIN_PASSWORD="${ADMIN_PASSWORD:-admin123456}"
RUN_ID="${RUN_ID:-$(date +%s)}"

CUSTOMER_EMAIL="vana_${RUN_ID}@test.com"
CUSTOMER_PASSWORD="abc123456"
SKU1="DELL-XPS15-${RUN_ID}"
SKU2="LOG-MX3-${RUN_ID}"

GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

step() { echo -e "\n${BLUE}=== $1 ===${NC}"; }
ok()   { echo -e "${GREEN}OK: $1${NC}"; }
info() { echo -e "${YELLOW}$1${NC}"; }

json_get() {
  local expr="$1"
  python3 -c "import sys,json; data=json.load(sys.stdin); print($expr)"
}

wait_for_gateway() {
  for _ in $(seq 1 45); do
    if curl -sf "$GW/health" > /dev/null 2>&1; then
      ok "API Gateway ready"
      return 0
    fi
    sleep 2
  done
  echo "API Gateway is not ready"
  return 1
}

wait_for_service() {
  local name="$1"
  local url="$2"

  for _ in $(seq 1 45); do
    if curl -sf "$url" > /dev/null 2>&1; then
      ok "$name ready"
      return 0
    fi
    sleep 2
  done

  echo "$name is not ready"
  return 1
}

wait_inventory_quantity() {
  local product_id="$1"
  local expected="$2"
  local token="$3"

  for _ in $(seq 1 30); do
    inv=$(curl -sf "$GW/api/inventory/$product_id")
    qty=$(printf '%s' "$inv" | json_get "data['quantity']")
    if [ "$qty" = "$expected" ]; then
      ok "Inventory product_id=$product_id quantity=$expected"
      return 0
    fi
    sleep 1
  done

  inv=$(curl -sf "$GW/api/inventory/$product_id")
  qty=$(printf '%s' "$inv" | json_get "data['quantity']")
  echo "Expected inventory product_id=$product_id quantity=$expected but got $qty"
  echo "Admin token was available: ${token:0:12}..."
  return 1
}

step "Wait for services"
wait_for_gateway
wait_for_service "User Service" "$GW/services/users/health"
wait_for_service "Product Service" "$GW/services/products/health"
wait_for_service "Inventory Service" "$GW/services/inventory/health"
wait_for_service "Order Service" "$GW/services/orders/health"

step "Login admin"
ADMIN_LOGIN=$(curl -sf -X POST "$GW/api/users/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$ADMIN_EMAIL\",\"password\":\"$ADMIN_PASSWORD\"}")
ADMIN_TOKEN=$(printf '%s' "$ADMIN_LOGIN" | json_get "data['access_token']")
ok "Admin login succeeded"

step "Register customer"
REG=$(curl -sf -X POST "$GW/api/users/register" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"Nguyen Van A\",\"email\":\"$CUSTOMER_EMAIL\",\"password\":\"$CUSTOMER_PASSWORD\"}")
USER_ID=$(printf '%s' "$REG" | json_get "data['id']")
ok "Customer registered user_id=$USER_ID email=$CUSTOMER_EMAIL"

step "Login customer"
LOGIN=$(curl -sf -X POST "$GW/api/users/login" \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"$CUSTOMER_EMAIL\",\"password\":\"$CUSTOMER_PASSWORD\"}")
CUSTOMER_TOKEN=$(printf '%s' "$LOGIN" | json_get "data['access_token']")
ok "Customer login succeeded"

step "Create products as admin"
P1=$(curl -sf -X POST "$GW/api/products" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"name\":\"Laptop Dell XPS 15\",\"price\":35000000,\"category\":\"electronics\",\"sku\":\"$SKU1\",\"description\":\"Core i7, 16GB RAM, 512GB SSD\"}")
P1_ID=$(printf '%s' "$P1" | json_get "data['id']")
ok "Product 1 created id=$P1_ID sku=$SKU1"

P2=$(curl -sf -X POST "$GW/api/products" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"name\":\"Chuot Logitech MX3\",\"price\":2500000,\"category\":\"accessories\",\"sku\":\"$SKU2\"}")
P2_ID=$(printf '%s' "$P2" | json_get "data['id']")
ok "Product 2 created id=$P2_ID sku=$SKU2"

step "Set inventory as admin"
curl -sf -X PUT "$GW/api/inventory/$P1_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"quantity\":50,\"product_name\":\"Laptop Dell XPS 15\"}" > /dev/null
curl -sf -X PUT "$GW/api/inventory/$P2_ID" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d "{\"quantity\":200,\"product_name\":\"Chuot Logitech MX3\"}" > /dev/null
wait_inventory_quantity "$P1_ID" 50 "$ADMIN_TOKEN"
wait_inventory_quantity "$P2_ID" 200 "$ADMIN_TOKEN"

step "Create order as customer"
ORDER=$(curl -sf -X POST "$GW/api/orders" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $CUSTOMER_TOKEN" \
  -d "{
    \"items\": [
      {\"product_id\": $P1_ID, \"quantity\": 1},
      {\"product_id\": $P2_ID, \"quantity\": 2}
    ],
    \"shipping_address\": \"123 Le Loi, Da Nang\",
    \"notes\": \"Giao buoi sang\"
  }")
ORDER_ID=$(printf '%s' "$ORDER" | json_get "data['id']")
TOTAL=$(printf '%s' "$ORDER" | json_get "data['total_amount']")
ok "Order created id=$ORDER_ID total=$TOTAL"
info "RabbitMQ event order.created should deduct inventory and notify customer"

step "Assert inventory after order.created"
wait_inventory_quantity "$P1_ID" 49 "$ADMIN_TOKEN"
wait_inventory_quantity "$P2_ID" 198 "$ADMIN_TOKEN"

step "Update order status as admin"
curl -sf -X PATCH "$GW/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"status":"confirmed"}' > /dev/null
ok "Order confirmed"

curl -sf -X PATCH "$GW/api/orders/$ORDER_ID/status" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -d '{"status":"shipped"}' > /dev/null
ok "Order shipped"

step "Read order as customer"
DETAIL=$(curl -sf "$GW/api/orders/$ORDER_ID" -H "Authorization: Bearer $CUSTOMER_TOKEN")
STATUS=$(printf '%s' "$DETAIL" | json_get "data['status']")
ok "Order detail status=$STATUS"

step "List customer orders"
ORDERS=$(curl -sf "$GW/api/orders/by-user/$USER_ID" -H "Authorization: Bearer $CUSTOMER_TOKEN")
COUNT=$(printf '%s' "$ORDERS" | json_get "len(data)")
ok "Customer has $COUNT order(s)"

step "Health checks"
for svc in users products orders inventory; do
  STATUS=$(curl -sf "$GW/services/$svc/health" | json_get "data['status']")
  ok "$svc-service health=$STATUS"
done

echo -e "\n${GREEN}All end-to-end checks passed.${NC}"
echo "RabbitMQ Management UI: http://localhost:15672 (guest/guest)"
echo "Notification logs: docker compose logs notification-service -f"
