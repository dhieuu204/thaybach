# Review Du An E-Commerce Microservices - Ban Node.js/NestJS

Tai lieu nay doi chieu source code hien tai voi yeu cau Chu de 4: phat trien ung dung Microservice, RESTful API va Message Queue.

## 1. Ket Luan Nhanh

Du an hien da duoc chuyen sang stack Node.js:

- Node.js 20 + NestJS cho cac service.
- Prisma + PostgreSQL rieng cho User/Product/Order/Inventory.
- RabbitMQ topic exchange cho event `order.*`.
- Nginx API Gateway.
- JWT auth, seed admin, phan quyen owner/admin.
- Demo script idempotent hon bang email/SKU random.
- Inventory Consumer co `event_id`, idempotency va retry/DLQ co ban.

Danh gia tong quan: **dap ung tot yeu cau de bai**, va tot hon ban cu o cac diem auth, demo, message idempotency va retry/DLQ.

## 2. Doi Chieu Yeu Cau

| Yeu cau | Tinh trang |
|---|---|
| It nhat 3 microservice | Dat: co User, Product, Order, Inventory, Notification |
| RESTful API | Dat: 4 service HTTP co endpoint rieng |
| Message Queue | Dat: RabbitMQ topic exchange `orders` |
| Database rieng | Dat: users_db, products_db, orders_db, inventory_db |
| API Gateway | Dat: Nginx route `/api/users`, `/api/products`, `/api/orders`, `/api/inventory` |
| Auth/JWT | Dat kha: admin/customer token, protected write API |
| Demo lien service | Dat: `test_flow.sh` |
| Xu ly loi message | Kha: retry queue, dead queue, idempotency |
| Bao cao | Can cap nhat bao cao nop bai neu can nop DOCX/PDF |

## 3. Diem Da Cai Thien

### 3.1. Gateway

`api-gateway/nginx.conf` da route ca collection endpoint co va khong co dau `/`:

```text
/api/products
/api/products/{id}
/api/orders
/api/orders/{id}
```

### 3.2. Auth va phan quyen

- User Service seed admin mac dinh: `admin@test.com / admin123456`.
- Product create/update/delete yeu cau admin.
- Inventory update yeu cau admin.
- Order create yeu cau customer/admin dang nhap.
- Order detail/list-by-user chi owner hoac admin.
- Order status/list-all chi admin.

### 3.3. Order khong tin `user_id` tu body

Order Service lay `user_id` tu JWT `sub`. Request tao order khong can gui `user_id`, tranh loi client tao don cho user khac.

### 3.4. Kiem tra ton kho truoc khi tao order

Order Service goi Inventory Service qua REST de check `available/quantity`. Neu khong du hang, service tra loi loi truoc khi tao order.

### 3.5. RabbitMQ event envelope

Event duoc publish theo dang:

```json
{
  "event_id": "uuid",
  "event_type": "order.created",
  "version": 1,
  "occurred_at": "2026-05-22T10:00:00.000Z",
  "source": "order-service",
  "correlation_id": "request-id",
  "data": {}
}
```

### 3.6. Idempotency

Inventory Service co bang `processed_messages`. Neu RabbitMQ deliver lai cung `event_id`, consumer ack va bo qua, khong tru/hoan kho lan 2.

### 3.7. Retry va dead queue

Inventory Consumer dung queue Node rieng:

- `inventory.order.created.node`
- `inventory.order.created.node.retry`
- `inventory.order.created.node.dead`
- `inventory.order.cancelled.node`
- `inventory.order.cancelled.node.retry`
- `inventory.order.cancelled.node.dead`

Message loi duoc retry toi da 3 lan, sau do dua vao dead queue.

## 4. Han Che Con Lai

- Chua lam Transactional Outbox. Neu order da commit nhung publish RabbitMQ fail, hien tai service log loi va response van co the thanh cong.
- Chua lam Saga bat dong bo day du. Hien dung cach don gian hon: Order check Inventory qua REST truoc khi tao order.
- Chua co OpenAPI/Swagger tu dong cho NestJS.
- Chua co unit/integration test bang Jest; hien co smoke test bang `test_flow.sh`.
- Chua chay duoc `docker compose up --build` trong moi truong hien tai vi may nay khong co Docker CLI.

## 5. Kiem Tra Da Thuc Hien

Da cai dependency va build TypeScript thanh cong cho:

- user-service
- product-service
- order-service
- inventory-service
- notification-service

Da chay:

```bash
npm run build
npm audit --omit=dev
```

Ket qua:

- 5/5 service build TypeScript thanh cong.
- Production dependencies khong co vulnerability theo `npm audit --omit=dev`.
- Chua verify runtime Docker do lenh `docker` khong co tren may hien tai.

## 6. Thu Tu Nen Lam Tiep

1. Tren may co Docker Desktop, chay:

   ```bash
   docker compose up --build
   ```

2. Sau khi service ready, chay:

   ```bash
   bash test_flow.sh
   ```

3. Neu demo pass, chup anh:

   - Terminal `test_flow.sh`.
   - RabbitMQ Management UI.
   - `docker compose ps`.
   - Logs notification-service.

4. Cap nhat bao cao nop bai theo stack Node.js/NestJS.

## 7. Danh Gia Cuoi

Ban Node.js/NestJS hien tai **dap ung day du yeu cau chinh cua de bai** va co them nhieu diem cong:

- Auth ro hon.
- Demo chay lai duoc.
- Message co `event_id`.
- Consumer idempotent.
- Co retry/DLQ.
- Kien truc Node/NestJS de trinh bay va mo rong.

Neu can nang cao nua, uu tien tiep theo nen la Transactional Outbox va Jest integration tests.
