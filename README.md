# E-Commerce Microservices - Node.js/NestJS

Do an microservice cho bai toan ban hang truc tuyen. He thong dung RESTful API cho giao tiep dong bo va RabbitMQ cho giao tiep bat dong bo.

## Tech Stack

| Thanh phan | Cong nghe |
|---|---|
| Backend services | Node.js 20, NestJS |
| ORM | Prisma |
| Database | PostgreSQL 15 |
| Message broker | RabbitMQ 3.12 topic exchange |
| API Gateway | Nginx |
| Auth | JWT + bcryptjs |
| Container | Docker, Docker Compose |
| Demo | Bash, curl |

## Kien Truc

```text
Client
  -> API Gateway (Nginx :80)
      -> User Service (:8001)      -> users_db
      -> Product Service (:8002)   -> products_db
      -> Order Service (:8003)     -> orders_db
      -> Inventory Service (:8004) -> inventory_db

Order Service -- publish order.* --> RabbitMQ topic exchange "orders"
RabbitMQ -- order.created/order.cancelled --> Inventory Service
RabbitMQ -- order.* ----------------------> Notification Service
```

## Services

| Service | Vai tro |
|---|---|
| user-service | Dang ky, dang nhap, JWT, seed admin |
| product-service | CRUD san pham, search/filter/pagination |
| order-service | Tao don, check product/stock, publish order events |
| inventory-service | Quan ly ton kho, consume order events, idempotency, retry/DLQ |
| notification-service | Consume order events va log email/SMS/push |
| api-gateway | Reverse proxy qua Nginx |

## Chay He Thong

```bash
docker compose up --build
```

Chay nen:

```bash
docker compose up --build -d
```

Dung he thong:

```bash
docker compose down
```

Xoa ca volume data:

```bash
docker compose down -v
```

## Tai Khoan Admin Mac Dinh

Admin duoc seed khi User Service khoi dong:

```text
email:    admin@test.com
password: admin123456
```

Co the doi trong `docker-compose.yml` qua `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME`.

## URLs

| Thanh phan | URL |
|---|---|
| API Gateway | http://localhost |
| User Service | http://localhost:8001 |
| Product Service | http://localhost:8002 |
| Order Service | http://localhost:8003 |
| Inventory Service | http://localhost:8004 |
| RabbitMQ Management | http://localhost:15672 |

RabbitMQ login:

```text
guest / guest
```

## Demo End-to-End

Sau khi container da khoi dong:

```bash
bash test_flow.sh
```

Script se:

1. Login admin.
2. Tao customer random va login customer.
3. Tao product bang admin token.
4. Nhap kho bang admin token.
5. Tao order bang customer token.
6. Order Service check Product/Inventory qua REST.
7. Order Service publish `order.created`.
8. Inventory Service consume event va tru kho.
9. Notification Service log thong bao.
10. Cap nhat trang thai order bang admin token.
11. Kiem tra order va health endpoint.

Script dung email/SKU random nen co the chay lai nhieu lan ma khong can xoa volume.

## REST API Chinh

### User Service

| Method | Endpoint | Quyen |
|---|---|---|
| POST | `/api/users/register` | public |
| POST | `/api/users/login` | public |
| GET | `/api/users/me` | user |
| GET | `/api/users/{id}` | public/internal demo |
| PUT | `/api/users/{id}` | owner/admin |
| DELETE | `/api/users/{id}` | admin |
| GET | `/api/users` | admin |

### Product Service

| Method | Endpoint | Quyen |
|---|---|---|
| GET | `/api/products` | public |
| GET | `/api/products/{id}` | public |
| GET | `/api/products/categories/list` | public |
| POST | `/api/products` | admin |
| PUT | `/api/products/{id}` | admin |
| DELETE | `/api/products/{id}` | admin |

### Order Service

| Method | Endpoint | Quyen |
|---|---|---|
| POST | `/api/orders` | user |
| GET | `/api/orders/{id}` | owner/admin |
| GET | `/api/orders/by-user/{user_id}` | owner/admin |
| PATCH | `/api/orders/{id}/status` | admin |
| DELETE | `/api/orders/{id}` | owner/admin |
| GET | `/api/orders` | admin |

### Inventory Service

| Method | Endpoint | Quyen |
|---|---|---|
| GET | `/api/inventory` | public/demo |
| GET | `/api/inventory/{product_id}` | public/demo |
| PUT | `/api/inventory/{product_id}` | admin |

## RabbitMQ

Exchange:

```text
orders (topic, durable)
```

Routing keys:

| Routing key | Producer | Consumer |
|---|---|---|
| `order.created` | Order Service | Inventory, Notification |
| `order.confirmed` | Order Service | Notification |
| `order.shipped` | Order Service | Notification |
| `order.delivered` | Order Service | Notification |
| `order.cancelled` | Order Service | Inventory, Notification |

Event envelope:

```json
{
  "event_id": "uuid",
  "event_type": "order.created",
  "version": 1,
  "occurred_at": "2026-05-22T10:00:00.000Z",
  "source": "order-service",
  "correlation_id": "request-id",
  "data": {
    "order_id": 1,
    "user_id": 2,
    "items": []
  }
}
```

Inventory Service luu `event_id` vao bang `processed_messages` de tranh xu ly trung message. Neu xu ly loi, message duoc dua vao retry queue, sau qua so lan retry se vao dead queue.

## Ghi Chu

Prisma dung `prisma db push` khi container start de khoi tao schema nhanh cho do an. Neu chuyen sang moi truong production, nen thay bang Prisma Migrate hoac quy trinh migration chinh thuc.
