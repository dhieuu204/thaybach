# De Xuat Chinh Sua Hoan Thien Du An E-Commerce Microservices

> Luu y cap nhat: source code hien tai da duoc chuyen sang Node.js/NestJS + Prisma theo phan lon cac muc trong tai lieu nay. De xem review dung voi ban moi, doc `PROJECT_REVIEW.md`.

Tai lieu nay la ban de xuat chinh sua co thu tu uu tien cho du an `ecommerce-microservices`. Muc tieu khong chi la "chay duoc demo", ma la lam cho bai do an bao ve vung hon: kien truc ro rang, demo on dinh, xu ly loi co ly do, va co cau tra loi tot cho cac cau hoi ve microservice.

## 1. Ket Luan Nhanh

Du an hien tai da dat muc nen tang:

- Co 5 service nghiep vu: User, Product, Order, Inventory, Notification.
- Co RESTful API cho User/Product/Order/Inventory.
- Co RabbitMQ topic exchange va consumer cho Inventory/Notification.
- Co PostgreSQL rieng cho cac service chinh.
- Co Docker Compose, API Gateway Nginx va script demo end-to-end.

Tuy nhien, neu co thoi gian de lam chi chu, nen sua theo 4 muc:

| Muc | Muc tieu | Trang thai mong muon |
|---|---|---|
| P0 | Sua loi chan demo | Gateway route dung, demo chay lai duoc nhieu lan |
| P1 | Lam bai nop chac diem | Bao cao day du, script test co assert, auth co ban |
| P2 | Lam kien truc dung microservice hon | Stock reservation/Saga, idempotency, retry/DLQ that |
| P3 | Nang cao chat luong ky thuat | Outbox, correlation id, healthcheck app, env, migration/test |

Khuyen nghi: lam het P0 va P1 truoc. Neu co thoi gian, lam P2 theo tung buoc nho, vi P2 dung cham truc tiep vao flow tao don hang va message queue.

## 2. Nguyen Tac Chinh Sua

Khi sua, nen giu dung tinh chat do an microservice:

1. Khong bien du an thanh monolith.
2. Service nao quan ly du lieu cua service do.
3. Service khac muon lay du lieu thi goi API hoac nhan event, khong doc database truc tiep.
4. Message queue phai co vai tro that trong luong nghiep vu, khong chi log cho co.
5. Demo phai chay lai duoc nhieu lan ma khong can xoa volume.
6. Neu co diem han che chua sua het, phai ghi ro trong bao cao va biet cach giai thich khi bao ve.

## 3. Hien Trang Can Luu Y

### 3.1. Diem manh

- Tach service theo mien nghiep vu kha hop ly.
- Product Service co filter/search/pagination.
- User Service co JWT va role `admin/customer`.
- Order Service co goi Product Service bang REST de lay snapshot gia/san pham.
- Inventory Service consume `order.created` va `order.cancelled`.
- Notification Service consume wildcard `order.*`.
- Docker Compose co RabbitMQ Management UI.

### 3.2. Diem yeu quan trong

- API Gateway co nguy co khong route duoc collection endpoint nhu `/api/products`, `/api/orders`.
- `test_flow.sh` dung email/SKU co dinh, chay lai lan 2 co the fail.
- Product/Inventory/Order write API chua bao ve JWT/admin dong deu.
- Order Service nhan `user_id` tu request body, client co the tao don cho user khac.
- Order Service chua kiem tra ton kho truoc khi tao don.
- Inventory Consumer tru kho sau khi nhan message, nhung neu thieu hang thi chi log warning, order van ton tai.
- Message retry dang `requeue=True`, co the tao retry vo han.
- Dead-letter queue moi duoc tao ten, chua cau hinh DLX/retry limit that su.
- Chua co idempotency, message bi xu ly lai co the tru kho/hoan kho nhieu lan.
- Publish event fail sau khi order da commit co the lam lech du lieu.
- Chua co correlation/request id xuyen suot REST va RabbitMQ.

## 4. Lo Trinh De Xuat

### Giai doan 1: On dinh demo va bai nop

Lam cac muc:

- P0.1 Sua API Gateway route.
- P0.2 Lam `test_flow.sh` idempotent.
- P1.1 Viet bao cao chinh thuc.
- P1.2 Them assert va healthcheck vao demo.
- P1.3 Bao ve auth co ban cho cac write API quan trong.

Ket qua mong muon:

- `docker compose up --build` chay duoc.
- `bash test_flow.sh` chay duoc nhieu lan lien tiep.
- Co bang endpoint, so do kien truc, so do sequence trong bao cao.
- Bao ve co the noi ro luong REST sync va RabbitMQ async.

### Giai doan 2: Chinh chu ve consistency va message queue

Lam cac muc:

- P2.1 Them `event_id` va idempotency cho Inventory Consumer.
- P2.2 Cau hinh retry queue va dead-letter queue that.
- P2.3 Cai tien ton kho bang reservation hoac Saga.
- P2.4 Xu ly publish event fail bang outbox don gian.

Ket qua mong muon:

- Message bi deliver lai khong tru kho 2 lan.
- Message loi khong retry vo han.
- Neu RabbitMQ tam thoi loi, event co the retry publish.
- Neu ton kho khong du, order khong bi coi la thanh cong that.

### Giai doan 3: Nang cao va lam dep phan bao ve

Lam cac muc:

- P3.1 Them `.env.example`, giam hard-code secret/password.
- P3.2 Them app healthcheck trong Docker Compose.
- P3.3 Them correlation id vao log va message.
- P3.4 Them test tu dong bang pytest hoac script smoke test nang cap.
- P3.5 Neu muon chuyen nghiep hon, them Alembic migration.

## 5. De Xuat Chi Tiet Theo Hang Muc

## P0.1 - Sua API Gateway Route

### Van de

File: `api-gateway/nginx.conf`

Hien tai:

```nginx
location /api/users/      { proxy_pass http://user_svc/api/users/; }
location /api/products/   { proxy_pass http://product_svc/api/products/; }
location /api/orders/     { proxy_pass http://order_svc/api/orders/; }
location /api/inventory/  { proxy_pass http://inventory_svc/api/inventory/; }
```

Nginx location co dau `/` cuoi se khong match chinh xac endpoint collection khong co slash, vi du:

- `/api/products`
- `/api/orders`
- `/api/inventory`
- `/api/users`

Trong khi `test_flow.sh` dang goi cac endpoint khong co slash cuoi.

### De xuat sua

Dung cap route exact va prefix:

```nginx
location = /api/users { proxy_pass http://user_svc; }
location /api/users/  { proxy_pass http://user_svc; }

location = /api/products { proxy_pass http://product_svc; }
location /api/products/  { proxy_pass http://product_svc; }

location = /api/orders { proxy_pass http://order_svc; }
location /api/orders/  { proxy_pass http://order_svc; }

location = /api/inventory { proxy_pass http://inventory_svc; }
location /api/inventory/  { proxy_pass http://inventory_svc; }
```

Ly do nen dung `proxy_pass http://service` thay vi gan them path:

- Giu nguyen URI goc gui den FastAPI.
- Tranh loi rewrite path khong mong muon.
- Endpoint `/api/products` va `/api/products/{id}` deu vao dung Product Service.

### Tieu chi nghiem thu

Chay duoc:

```bash
curl -i http://localhost/api/products
curl -i http://localhost/api/orders
curl -i http://localhost/api/inventory
curl -i http://localhost/api/users/register
```

Trong do:

- `GET /api/products` tra `200`.
- `GET /api/orders` co the tra `200`.
- `GET /api/inventory` tra `200`.
- `POST /api/users/register` route duoc den User Service.

## P0.2 - Lam Demo Script Chay Lai Duoc Nhieu Lan

### Van de

File: `test_flow.sh`

Script hien dung email va SKU co dinh:

- `vana@test.com`
- `DELL-XPS15`
- `LOG-MX3`

Neu data volume con ton tai, chay lan 2 co the fail vi trung email/SKU.

Script cung dang dung `sleep 2` de cho consumer xu ly. Cach nay de fail neu may cham hoac RabbitMQ xu ly tre.

### De xuat sua

Them suffix ngau nhien:

```bash
RUN_ID="$(date +%s)"
EMAIL="vana_${RUN_ID}@test.com"
SKU1="DELL-XPS15-${RUN_ID}"
SKU2="LOG-MX3-${RUN_ID}"
```

Dung cac bien nay khi register va create product.

Thay `sleep 2` bang polling co timeout:

```bash
wait_inventory_quantity() {
  local product_id="$1"
  local expected="$2"
  local timeout="${3:-30}"

  for i in $(seq 1 "$timeout"); do
    qty=$(curl -sf "$GW/api/inventory/$product_id" | python3 -c "import sys,json; print(json.load(sys.stdin)['quantity'])")
    if [ "$qty" = "$expected" ]; then
      return 0
    fi
    sleep 1
  done

  echo "Expected inventory $product_id quantity=$expected but got $qty"
  return 1
}
```

Them assert ro rang:

- Sau khi nhap kho: Laptop = 50, Mouse = 200.
- Sau khi tao order: Laptop = 49, Mouse = 198.
- Sau khi cancel order neu demo cancel: Laptop/Mouse duoc hoan dung so luong.

### Tieu chi nghiem thu

Chay lien tiep:

```bash
bash test_flow.sh
bash test_flow.sh
bash test_flow.sh
```

Ca 3 lan deu pass ma khong can `docker compose down -v`.

## P1.1 - Tao Bao Cao Chinh Thuc

### Van de

Repo co `README.md`, `PROJECT_REVIEW.md`, `TIM_HIEU_DU_AN_VA_DE_BAI.md`, nhung nen co mot file bao cao nop bai rieng. Giang vien thuong cham theo bao cao, khong chi theo code.

### De xuat tao file

Tao:

- `BAO_CAO_DO_AN.md`, sau do export PDF/DOCX neu can.

Noi dung nen gom:

1. Gioi thieu bai toan ecommerce.
2. Ly do chon microservice.
3. Kien truc tong quan.
4. Danh sach service va nhiem vu tung service.
5. Database rieng cua tung service.
6. Thiet ke RESTful API.
7. Thiet ke RabbitMQ exchange/queue/routing key.
8. Sequence diagram luong tao don.
9. Sequence diagram luong huy don.
10. Xu ly loi: DB retry, Product timeout, RabbitMQ retry, ack/nack.
11. Demo va ket qua test.
12. Han che va huong phat trien.

### So do kien truc nen dua vao bao cao

```mermaid
flowchart LR
    Client["Client"] --> Gateway["API Gateway (Nginx)"]
    Gateway --> User["User Service"]
    Gateway --> Product["Product Service"]
    Gateway --> Order["Order Service"]
    Gateway --> Inventory["Inventory Service"]

    User --> UserDB[("users_db")]
    Product --> ProductDB[("products_db")]
    Order --> OrderDB[("orders_db")]
    Inventory --> InventoryDB[("inventory_db")]

    Order -- "REST: get product snapshot" --> Product
    Order -- "publish order.*" --> Rabbit["RabbitMQ topic exchange"]
    Rabbit -- "order.created/order.cancelled" --> Inventory
    Rabbit -- "order.*" --> Notification["Notification Service"]
```

### Sequence diagram nen dua vao bao cao

```mermaid
sequenceDiagram
    participant C as Client
    participant G as API Gateway
    participant O as Order Service
    participant P as Product Service
    participant R as RabbitMQ
    participant I as Inventory Service
    participant N as Notification Service

    C->>G: POST /api/orders
    G->>O: Forward request
    O->>P: GET /api/products/{id}
    P-->>O: Product snapshot
    O->>O: Save order to orders_db
    O->>R: Publish order.created
    R-->>I: Deliver order.created
    R-->>N: Deliver order.created
    I->>I: Deduct/reserve stock
    N->>N: Log email/SMS/push notification
    O-->>G: Order response
    G-->>C: 201 Created
```

### Tieu chi nghiem thu

Bao cao tra loi duoc cac cau hoi:

- He thong co bao nhieu microservice?
- Moi service quan ly du lieu nao?
- REST API duoc dung o dau?
- Message Queue duoc dung o dau?
- Vi sao Order Service khong doc truc tiep database Product?
- Neu Product Service timeout thi sao?
- Neu message loi thi sao?
- Han che hien tai la gi?

## P1.2 - Bao Ve Auth Va Phan Quyen Co Ban

### Van de

User Service co JWT, nhung cac service khac chua dung JWT. Hien tai:

- Ai cung co the tao/sua/xoa product.
- Ai cung co the nhap kho.
- Ai cung co the cap nhat status order.
- Client co the gui `user_id` bat ky khi tao order.

Day la diem rat de bi hoi khi bao ve.

### De xuat sua toi thieu

Them file auth nho vao Product/Order/Inventory Service, co logic decode JWT giong User Service:

- `product-service/app/auth.py`
- `order-service/app/auth.py`
- `inventory-service/app/auth.py`

Vi moi service build Docker rieng, cach don gian nhat la copy helper auth sang tung service. Neu muon dep hon co the tao shared package, nhung voi do an mon hoc thi copy helper la de demo nhat.

Noi dung chinh:

```python
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from jose import JWTError, jwt
import os

SECRET_KEY = os.getenv("JWT_SECRET", "change-me-in-production")
ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
security = HTTPBearer(auto_error=True)

def decode_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except JWTError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired token")

def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    return decode_token(credentials.credentials)

def require_admin(credentials: HTTPAuthorizationCredentials = Depends(security)) -> dict:
    payload = decode_token(credentials.credentials)
    if payload.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return payload
```

### Endpoint nen bao ve

Product Service:

| Endpoint | Quyen |
|---|---|
| `GET /api/products` | public |
| `GET /api/products/{id}` | public |
| `GET /api/products/categories/list` | public |
| `POST /api/products` | admin |
| `PUT /api/products/{id}` | admin |
| `DELETE /api/products/{id}` | admin |

Inventory Service:

| Endpoint | Quyen |
|---|---|
| `GET /api/inventory` | admin hoac public demo |
| `GET /api/inventory/{product_id}` | admin hoac public demo |
| `PUT /api/inventory/{product_id}` | admin |

Order Service:

| Endpoint | Quyen |
|---|---|
| `POST /api/orders` | customer/admin dang nhap |
| `GET /api/orders/{id}` | owner hoac admin |
| `GET /api/orders/by-user/{user_id}` | owner hoac admin |
| `PATCH /api/orders/{id}/status` | admin |
| `DELETE /api/orders/{id}` | owner neu pending/confirmed, hoac admin |
| `GET /api/orders` | admin |

### Sua schema order

Hien tai `OrderCreate` co `user_id`. Nen doi thanh:

```python
class OrderCreate(BaseModel):
    items: List[OrderItemIn] = Field(..., min_length=1)
    shipping_address: Optional[str] = None
    notes: Optional[str] = None
```

Trong `create_order`, lay user tu token:

```python
payload: dict = Depends(get_current_user)
user_id = int(payload["sub"])
```

Neu muon giu demo don gian, co the tam thoi van cho body co `user_id`, nhung uu tien token va ghi ro:

- Neu co token thi lay `sub`.
- Khong tin `user_id` tu client.

### Tao admin cho demo

Hien register mac dinh tao customer, nen can cach tao admin. Co 2 phuong an:

Phuong an de demo:

- Them seed admin khi User Service startup, doc tu env:
  - `ADMIN_EMAIL`
  - `ADMIN_PASSWORD`
  - `ADMIN_NAME`

Neu user admin chua ton tai thi tao role `admin`.

Phuong an don gian hon nhung kem dep hon:

- Cho `UserRegister` nhan `role`, nhung khong nen public vi ai cung co the dang ky admin.

Khuyen nghi dung seed admin tu env.

### Tieu chi nghiem thu

- Tao product khong co token tra `401`.
- Tao product bang customer token tra `403`.
- Tao product bang admin token tra `201`.
- Tao order khong co token tra `401`.
- Customer A khong xem/sua order cua Customer B.
- Admin xem duoc danh sach order.

## P1.3 - Nang Cap Demo Script Theo Auth Moi

Sau khi them auth:

1. Script tao customer random.
2. Script login customer lay `CUSTOMER_TOKEN`.
3. Script login admin lay `ADMIN_TOKEN`.
4. Tao product bang `ADMIN_TOKEN`.
5. Nhap kho bang `ADMIN_TOKEN`.
6. Tao order bang `CUSTOMER_TOKEN`.
7. Cap nhat status bang `ADMIN_TOKEN`.

Mau header:

```bash
-H "Authorization: Bearer $ADMIN_TOKEN"
-H "Authorization: Bearer $CUSTOMER_TOKEN"
```

Tieu chi nghiem thu:

- Script van pass sau khi bat auth.
- Trong bao cao co the noi ro public API va protected API.

## P2.1 - Them Event ID Va Idempotency

### Van de

RabbitMQ co the deliver lai message khi:

- Consumer crash sau khi update DB nhung truoc khi ack.
- Network loi.
- Message bi retry.
- Service restart giua chung.

Hien Inventory Consumer khong kiem tra message da xu ly chua. Neu `order.created` bi xu ly lai, ton kho bi tru them lan nua.

### De xuat sua

Moi event publish can co:

- `event_id`: UUID duy nhat.
- `event_type`: vi du `order.created`.
- `occurred_at`: timestamp.
- `correlation_id`: request id neu co.
- `payload`: noi dung nghiep vu.

Dang payload:

```json
{
  "event_id": "uuid",
  "event_type": "order.created",
  "occurred_at": "2026-05-22T10:00:00Z",
  "correlation_id": "request-id",
  "data": {
    "order_id": 123,
    "user_id": 5,
    "items": []
  }
}
```

Sua `order-service/app/publisher.py`:

- Neu caller chua truyen `event_id`, publisher tu tao UUID.
- Gan `message_id=event_id` trong `pika.BasicProperties`.
- Gan `correlation_id`.

Them model trong Inventory Service:

```python
class ProcessedMessage(Base):
    __tablename__ = "processed_messages"

    id = Column(Integer, primary_key=True)
    event_id = Column(String(64), unique=True, nullable=False, index=True)
    event_type = Column(String(100), nullable=False)
    processed_at = Column(DateTime, server_default=func.now())
```

Trong consumer:

1. Doc `event_id`.
2. Neu `event_id` da co trong `processed_messages`, ack ngay.
3. Neu chua co, xu ly nghiep vu.
4. Insert `processed_messages`.
5. Commit.
6. Ack.

### Tieu chi nghiem thu

Test bang cach publish lai cung mot message `order.created` co cung `event_id`:

- Lan 1: inventory bi tru.
- Lan 2: inventory khong bi tru tiep.
- Log co dong "duplicate event ignored".

## P2.2 - Cau Hinh Retry Va Dead-Letter Queue That

### Van de

Inventory Consumer hien co:

```python
ch.basic_nack(delivery_tag=method.delivery_tag, requeue=True)
```

Cach nay co the gay retry vo han. Neu message luon loi, consumer se xu ly di xu ly lai, log ngap, queue khong thoat duoc.

Hien co queue `inventory.dead_letter`, nhung chua cau hinh DLX nen chua phai DLQ that.

### De xuat sua

Dung 3 loai queue:

- Queue chinh: `inventory.order.created`
- Queue retry: `inventory.order.created.retry`
- Queue dead: `inventory.order.created.dead`

Cau hinh:

```python
ch.exchange_declare(exchange="orders", exchange_type="topic", durable=True)
ch.exchange_declare(exchange="inventory.retry", exchange_type="direct", durable=True)
ch.exchange_declare(exchange="inventory.dlx", exchange_type="direct", durable=True)

ch.queue_declare(
    queue="inventory.order.created",
    durable=True,
    arguments={
        "x-dead-letter-exchange": "inventory.dlx",
        "x-dead-letter-routing-key": "order.created.dead",
    },
)

ch.queue_declare(
    queue="inventory.order.created.retry",
    durable=True,
    arguments={
        "x-message-ttl": 10000,
        "x-dead-letter-exchange": "orders",
        "x-dead-letter-routing-key": "order.created",
    },
)

ch.queue_declare(queue="inventory.order.created.dead", durable=True)
```

Xu ly khi loi:

- Neu loi tam thoi va retry_count < 3: publish message sang retry queue voi header `x-retry-count + 1`, sau do ack message goc.
- Neu retry_count >= 3: reject/nack `requeue=False` de vao DLQ, hoac publish thang sang dead queue.
- Neu loi JSON: reject `requeue=False` ngay.

### Tieu chi nghiem thu

- Message loi khong lap vo han.
- Sau 3 lan retry, message nam o dead queue.
- RabbitMQ Management UI hien queue retry/dead.
- Bao cao co screenshot queue.

## P2.3 - Cai Tien Ton Kho: Chon Huong Nao?

Day la phan quan trong nhat neu muon bai that chi chu.

### Hien trang

Luong hien tai:

1. Client tao order.
2. Order Service validate product.
3. Order Service luu order status `pending`.
4. Order Service publish `order.created`.
5. Inventory Consumer tru kho.
6. Neu ton kho thieu, Inventory chi log warning.

Van de:

- User van nhan order thanh cong du ton kho khong du.
- Khong co trang thai `rejected`/`stock_failed`.
- Khong co co che rollback order.

### Phuong an A - Don gian, de lam, du bao ve

Order Service goi Inventory Service bang REST truoc khi tao order:

1. Validate product bang Product Service.
2. Goi Inventory Service check stock.
3. Neu thieu, tra `400`.
4. Neu du, tao order.
5. Publish `order.created`.
6. Inventory Consumer tru kho.

Uu diem:

- De lam.
- Giai quyet cau hoi "het hang thi sao".
- It thay doi kien truc.

Nhuoc diem:

- Van co race condition: 2 order tao cung luc co the cung check du hang.
- Van tru kho bat dong bo sau khi order da tao.
- Chua dung het truong `reserved`.

Phuong an A phu hop neu can sua nhanh, nhung chua that su dep.

### Phuong an B - Khuyen nghi neu co thoi gian: Reservation + Event

Tan dung truong `reserved` hien co trong Inventory model.

Them bang:

```python
class InventoryReservation(Base):
    __tablename__ = "inventory_reservations"

    id = Column(Integer, primary_key=True)
    order_id = Column(Integer, nullable=False, index=True)
    product_id = Column(Integer, nullable=False, index=True)
    quantity = Column(Integer, nullable=False)
    status = Column(String(30), default="reserved")  # reserved, committed, released
    created_at = Column(DateTime, server_default=func.now())
    updated_at = Column(DateTime, server_default=func.now(), onupdate=func.now())
```

Them API noi bo trong Inventory Service:

| Method | Endpoint | Chuc nang |
|---|---|---|
| `POST` | `/api/inventory/reservations` | Reserve stock cho order |
| `POST` | `/api/inventory/reservations/{order_id}/commit` | Tru stock that, giam reserved |
| `POST` | `/api/inventory/reservations/{order_id}/release` | Huy reserve, giam reserved |

Luong tao order:

1. Order Service validate product bang REST.
2. Order Service tao order status `pending`.
3. Order Service goi Inventory Service reserve stock voi `order_id` va items.
4. Neu reserve fail: order status `rejected` hoac xoa/rollback order, tra `400`.
5. Neu reserve ok: order status `confirmed` hoac `pending_payment`, publish `order.created`.
6. Notification Service thong bao dat hang thanh cong.

Luong cap nhat status:

- Khi order `shipped` hoac `confirmed`: commit reservation de tru stock that.
- Khi order `cancelled`: release reservation neu chua commit; neu da commit thi publish `order.cancelled` de hoan kho.

Uu diem:

- Ton kho duoc giu cho order.
- Giam race condition neu dung transaction va row lock.
- Giai thich duoc `quantity`, `reserved`, `available`.
- Bao ve rat thuyet phuc.

Nhuoc diem:

- Phai sua nhieu file.
- Can them test de tranh sai flow.

### Phuong an C - Saga bat dong bo day du

Luong:

1. Order Service tao order status `pending`.
2. Publish `order.created`.
3. Inventory Service consume, reserve stock.
4. Inventory publish:
   - `inventory.reserved`
   - hoac `inventory.rejected`
5. Order Service consume inventory event:
   - reserved -> status `confirmed`
   - rejected -> status `cancelled`/`rejected`
6. Notification consume status/event tuong ung.

Uu diem:

- The hien microservice/event-driven rat ro.
- Giam coupling REST giua Order va Inventory.

Nhuoc diem:

- Order Service can them RabbitMQ consumer.
- Flow bat dong bo nen API tao order khong the bao "confirmed" ngay.
- Demo can polling status order.
- Kho hon, de sinh bug hon.

Khuyen nghi: neu day la do an mon hoc va co thoi gian vua phai, chon Phuong an B. Neu muon nang cao diem kien truc va chap nhan phuc tap, chon Phuong an C.

## P2.4 - Transactional Outbox Cho Order Service

### Van de

Hien tai:

1. Order Service commit order vao DB.
2. Goi `publish_event`.
3. Neu publish fail, request van thanh cong.

Ket qua:

- Order co trong `orders_db`.
- Inventory/Notification khong nhan event.
- Du lieu lech.

### De xuat sua

Them bang `outbox_events` trong Order Service:

```python
class OutboxEvent(Base):
    __tablename__ = "outbox_events"

    id = Column(String(36), primary_key=True)
    aggregate_type = Column(String(50), nullable=False)
    aggregate_id = Column(Integer, nullable=False)
    routing_key = Column(String(100), nullable=False)
    payload = Column(JSON, nullable=False)
    status = Column(String(30), default="pending")  # pending, published, failed
    retry_count = Column(Integer, default=0)
    last_error = Column(String(500))
    created_at = Column(DateTime, server_default=func.now())
    published_at = Column(DateTime)
```

Khi tao order:

- Insert order va outbox event trong cung DB transaction.
- Commit mot lan.
- API response co the tra thanh cong sau khi event da nam trong outbox.

Background worker:

- Moi 2-5 giay doc event `pending`.
- Publish RabbitMQ.
- Thanh cong thi mark `published`.
- Fail thi tang `retry_count`, luu `last_error`.

Uu diem:

- Khong mat event neu RabbitMQ tam thoi down.
- Giai thich duoc consistency trong he phan tan.

Tieu chi nghiem thu:

- Tat RabbitMQ, tao order.
- Order duoc tao, outbox co event pending.
- Bat RabbitMQ lai, worker publish event, outbox thanh `published`.
- Inventory/Notification nhan event sau khi broker len lai.

Ghi chu: day la muc nang cao. Neu thoi gian khong du, it nhat can ghi han che trong bao cao.

## P2.5 - Chuan Hoa Event Schema

Hien payload moi event dang hoi khac nhau. Nen chuan hoa:

```json
{
  "event_id": "uuid",
  "event_type": "order.created",
  "version": 1,
  "occurred_at": "2026-05-22T10:00:00Z",
  "correlation_id": "request-id",
  "source": "order-service",
  "data": {
    "order_id": 1,
    "user_id": 2,
    "items": []
  }
}
```

Loi ich:

- Consumer de validate.
- De them idempotency.
- Log de truy vet.
- Bao cao trong phan message queue trong sang hon.

Can sua:

- `order-service/app/publisher.py`
- `inventory-service/app/consumer.py`
- `notification-service/app/main.py`

## P3.1 - Them Correlation ID

### Van de

Nginx da set:

```nginx
proxy_set_header X-Request-ID $request_id;
```

Nhung FastAPI service chua lay va log `X-Request-ID`. Message RabbitMQ cung chua co correlation id.

### De xuat sua

Them middleware vao cac FastAPI service:

```python
import uuid
from fastapi import Request

@app.middleware("http")
async def add_request_id(request: Request, call_next):
    request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
    request.state.request_id = request_id
    response = await call_next(request)
    response.headers["X-Request-ID"] = request_id
    return response
```

Khi publish event:

- Truyen `correlation_id`.
- Set `pika.BasicProperties(correlation_id=correlation_id)`.

Consumer log:

```text
correlation_id=... event_id=... order_id=...
```

Tieu chi nghiem thu:

- Mot request tao order co cung request id trong log gateway, order-service, inventory-service, notification-service.

## P3.2 - Them Healthcheck Cho App Containers

Docker Compose hien co healthcheck cho database va RabbitMQ. Nen them healthcheck cho app service:

```yaml
user-service:
  healthcheck:
    test: ["CMD", "python", "-c", "import urllib.request; urllib.request.urlopen('http://localhost:8000/health')"]
    interval: 10s
    timeout: 5s
    retries: 5
```

Tuong tu cho:

- product-service
- order-service
- inventory-service

Voi `notification-service`, vi khong co HTTP API, co the:

- Giu khong healthcheck.
- Hoac them endpoint nho bang FastAPI.
- Hoac dung healthcheck process don gian, nhung khong manh.

Khuyen nghi: voi do an, them healthcheck cho 4 HTTP service la du.

## P3.3 - Tach Bien Moi Truong

### Van de

`docker-compose.yml` hard-code:

- Database password.
- JWT secret.
- RabbitMQ credential.

### De xuat sua

Tao `.env.example`:

```env
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres123
JWT_SECRET=ms-ecom-secret-change-me
JWT_ALGORITHM=HS256
JWT_EXPIRE_HOURS=24
RABBITMQ_DEFAULT_USER=guest
RABBITMQ_DEFAULT_PASS=guest
ADMIN_EMAIL=admin@test.com
ADMIN_PASSWORD=admin123456
ADMIN_NAME=Admin
```

Sua `docker-compose.yml` dung:

```yaml
POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
JWT_SECRET: ${JWT_SECRET}
```

Tieu chi nghiem thu:

- `docker compose --env-file .env up --build` chay duoc.
- Repo co `.env.example`, khong commit `.env`.

## P3.4 - Them Test Tu Dong

### Test nen co

Unit test:

- Password hash/verify.
- JWT decode/role.
- Product schema validate price > 0.
- Order schema validate quantity > 0.
- Inventory reservation logic.
- Idempotency check duplicate event.

Integration/smoke test:

- Register/login.
- Admin tao product.
- Admin nhap kho.
- Customer tao order.
- Inventory reserve/tru kho.
- Notification log nhan event.
- Cancel order va hoan/release stock.
- Product Service down -> Order Service tra 503/504.

### De xuat cau truc

```text
tests/
  smoke/
    test_flow.sh
  pytest/
    test_auth.py
    test_inventory_reservation.py
    test_order_schema.py
```

Neu chua muon them pytest, it nhat nang cap `test_flow.sh` de co assert chat.

## P3.5 - Alembic Migration

Hien cac service dung:

```python
Base.metadata.create_all(bind=engine)
```

Voi demo mon hoc thi chap nhan duoc. Neu muon chuyen nghiep hon:

- Them Alembic cho User/Product/Order/Inventory.
- Tao migration cho bang hien tai va bang moi.
- Khi container start, chay migration truoc khi start app.

Can can nhac:

- Them Alembic lam project phuc tap hon.
- Neu thoi gian uu tien bao ve, co the giu `create_all` va giai thich trong bao cao: "Do day la demo do an, nhom dung SQLAlchemy create_all de khoi tao schema; huong phat trien la Alembic migration".

## 6. Thu Tu Lam Cu The

### Buoc 1: Sua gateway va test demo hien tai

File:

- `api-gateway/nginx.conf`
- `test_flow.sh`

Viec lam:

- Sua route exact/prefix.
- Random email/SKU.
- Them polling inventory.
- Them assert quantity.

Nghiem thu:

- `bash test_flow.sh` pass 3 lan.

### Buoc 2: Tao bao cao

File:

- `BAO_CAO_DO_AN.md`

Viec lam:

- Dua kien truc, API, MQ, demo, loi va han che vao bao cao.
- Them Mermaid diagram.
- Chup anh Docker Compose/RabbitMQ/test_flow neu can nop docx/pdf.

Nghiem thu:

- Bao cao doc rieng van hieu du an, khong can mo code.

### Buoc 3: Them admin seed va auth cho write API

File:

- `user-service/app/main.py`
- `product-service/app/auth.py`
- `product-service/app/main.py`
- `inventory-service/app/auth.py`
- `inventory-service/app/main.py`
- `order-service/app/auth.py`
- `order-service/app/main.py`
- `order-service/app/schemas.py`
- `docker-compose.yml`
- `test_flow.sh`

Viec lam:

- Seed admin tu env.
- Protect product/inventory/order endpoint.
- Order lay user tu token.
- Script dung admin/customer token.

Nghiem thu:

- API public/protected dung nhu mong doi.

### Buoc 4: Idempotency va event schema

File:

- `order-service/app/publisher.py`
- `inventory-service/app/models.py`
- `inventory-service/app/consumer.py`
- `notification-service/app/main.py`

Viec lam:

- Them event envelope.
- Them `event_id`.
- Them `processed_messages`.
- Consumer duplicate thi ack khong xu ly lai.

Nghiem thu:

- Publish duplicate event khong lam sai inventory.

### Buoc 5: Retry/DLQ

File:

- `inventory-service/app/consumer.py`
- Co the them `notification-service/app/main.py` neu muon retry notification.

Viec lam:

- Khai bao DLX/retry queue.
- Gioi han retry.
- Message loi vao dead queue.

Nghiem thu:

- RabbitMQ Management UI hien retry/dead queue.
- Message loi khong lap vo han.

### Buoc 6: Reservation hoac Saga

Khuyen nghi lam Phuong an B truoc.

File:

- `inventory-service/app/models.py`
- `inventory-service/app/schemas.py`
- `inventory-service/app/main.py`
- `order-service/app/main.py`
- `order-service/app/schemas.py`
- `test_flow.sh`

Viec lam:

- Them reservation model.
- Them reserve/commit/release endpoint.
- Order create reserve stock.
- Cancel release/restore stock.

Nghiem thu:

- Tao order qua so luong ton kho tra loi hop ly.
- Tao 2 order canh tranh khong lam stock am.
- Cancel order xu ly stock dung.

### Buoc 7: Outbox

File:

- `order-service/app/models.py`
- `order-service/app/main.py`
- `order-service/app/publisher.py`
- Co the them `order-service/app/outbox.py`

Viec lam:

- Them bang outbox.
- Tao worker publish pending events.
- Order create ghi event vao outbox cung transaction.

Nghiem thu:

- RabbitMQ down khong lam mat event.
- RabbitMQ len lai thi event duoc publish.

## 7. Checklist Hoan Thanh

### Bat buoc nen lam

- [ ] Sua route API Gateway.
- [ ] Lam `test_flow.sh` chay lai duoc nhieu lan.
- [ ] Them assert inventory vao demo.
- [ ] Tao bao cao chinh thuc.
- [ ] Them sequence diagram tao order.
- [ ] Them bang REST API va RabbitMQ vao bao cao.
- [ ] Chup screenshot demo/RabbitMQ neu can.

### Nen lam de bao ve chac

- [ ] Them admin seed.
- [ ] Bao ve Product write API bang admin JWT.
- [ ] Bao ve Inventory update bang admin JWT.
- [ ] Order create lay user tu JWT, khong tin `user_id` body.
- [ ] Order status/list all chi admin.
- [ ] Script demo dung admin/customer token.
- [ ] Giai thich han che neu chua lam reservation/outbox.

### Nen lam neu co thoi gian

- [ ] Them event envelope va `event_id`.
- [ ] Them idempotency cho Inventory Consumer.
- [ ] Them retry queue va DLQ that.
- [ ] Cai tien ton kho bang reservation.
- [ ] Them correlation id.
- [ ] Them `.env.example`.
- [ ] Them healthcheck app service trong Docker Compose.

### Nang cao

- [ ] Transactional Outbox.
- [ ] Saga bat dong bo day du.
- [ ] Alembic migration.
- [ ] Pytest integration test.
- [ ] Monitoring/logging/tracing.

## 8. Cau Tra Loi Bao Ve Sau Khi Sua

### Neu duoc hoi: "Vi sao dung Message Queue?"

Tra loi:

> He thong dung REST API cho cac thao tac can ket qua ngay, vi du Order Service goi Product Service de lay snapshot san pham. Message Queue duoc dung cho cac xu ly bat dong bo sau khi co su kien don hang, nhu cap nhat ton kho va gui thong bao. Cach nay giam coupling giua Order Service voi Inventory/Notification, dong thoi neu consumer cham hoac restart thi message van co the nam trong queue.

### Neu duoc hoi: "Neu message bi xu ly hai lan thi sao?"

Neu da lam idempotency:

> Moi event co `event_id`. Inventory Service luu cac `event_id` da xu ly trong bang `processed_messages`. Neu RabbitMQ deliver lai message cu, consumer nhan ra duplicate va ack ngay, khong tru kho lan nua.

Neu chua lam:

> Hien tai day la han che da duoc nhom ghi nhan. Huong phat trien la them `event_id` va bang `processed_messages` de dam bao idempotency.

### Neu duoc hoi: "Neu RabbitMQ down sau khi order da luu DB?"

Neu da lam outbox:

> Order Service ghi event vao bang outbox trong cung transaction voi order. Worker se publish lai khi RabbitMQ san sang, nen khong mat event.

Neu chua lam:

> Hien tai service log loi publish va khong fail request, day la han che ve consistency. Nhom de xuat Transactional Outbox de khac phuc.

### Neu duoc hoi: "Neu ton kho khong du?"

Neu da lam reservation:

> Order Service goi Inventory Service de reserve stock. Inventory Service kiem tra `available = quantity - reserved`. Neu khong du thi reject order, neu du thi tang `reserved`. Khi order duoc xac nhan/giao, reservation duoc commit; khi huy, reservation duoc release.

Neu chi lam check stock:

> Order Service kiem tra ton kho truoc khi tao order. Neu khong du thi tra loi loi cho client. Day la phuong an don gian; huong nang cao la reservation/Saga.

### Neu duoc hoi: "Tai sao moi service co database rieng?"

Tra loi:

> De dam bao tinh doc lap cua microservice. User Service quan ly users_db, Product Service quan ly products_db, Order Service quan ly orders_db, Inventory Service quan ly inventory_db. Service khac khong doc truc tiep database cua nhau ma giao tiep qua REST API hoac event RabbitMQ.

## 9. Uoc Luong Thoi Gian

| Hang muc | Uoc luong | Rui ro |
|---|---:|---|
| Sua Gateway | 15-30 phut | Thap |
| Random va assert `test_flow.sh` | 1-2 gio | Thap |
| Bao cao chinh thuc | 3-6 gio | Thap |
| Admin seed + auth protected API | 3-5 gio | Trung binh |
| Order lay user tu JWT | 1-2 gio | Trung binh |
| Event envelope + idempotency | 3-6 gio | Trung binh |
| Retry/DLQ | 3-6 gio | Trung binh |
| Reservation | 6-12 gio | Cao |
| Outbox | 6-12 gio | Cao |
| Saga day du | 1-2 ngay | Cao |

Neu muc tieu la nop bai dep va bao ve chac, nen chia:

- Ngay 1: Gateway, test script, bao cao khung.
- Ngay 2: Auth/admin seed, script theo token.
- Ngay 3: Idempotency, DLQ, hoan thien bao cao.
- Ngay 4 tro di: Reservation/outbox neu con thoi gian.

## 10. Khuyen Nghi Cuoi

Thu tu uu tien tot nhat:

1. Sua Gateway vi no co the lam demo fail ngay lap tuc.
2. Sua `test_flow.sh` de demo chay lai duoc nhieu lan.
3. Lam bao cao chinh thuc, vi day la thu giang vien se doc.
4. Them auth/admin vi day la loi de bi hoi.
5. Them idempotency va DLQ vi day la phan dung chat message queue.
6. Cai tien stock reservation neu muon bai noi bat.
7. Them outbox neu muon giai quyet cau hoi consistency mot cach rat thuyet phuc.

Neu khong du thoi gian lam het, it nhat phai ghi ro cac han che trong bao cao va trinh bay duoc huong khac phuc. Mot bai do an microservice tot khong nhat thiet phai giai quyet tat ca van de production, nhung phai cho thay minh hieu van de va co thiet ke cai tien hop ly.
