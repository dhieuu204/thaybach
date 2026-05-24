# Tìm Hiểu Đề Bài Và Dự Án E-Commerce Microservices

Tài liệu này dùng để nắm nhanh **đề bài Chủ đề 4** và hiểu dự án `ecommerce-microservices` đang giải quyết bài toán gì, các service phối hợp với nhau như thế nào, và cần chuẩn bị những gì khi báo cáo/bảo vệ.

## 1. Đề Bài Yêu Cầu Gì?

Đề bài của bạn là:

> Chủ đề 4: Phát triển ứng dụng Microservice.  
> Yêu cầu: sử dụng RESTful API và giao tiếp hàng đợi thông điệp, message queue.

Nói đơn giản, đề bài muốn bạn xây dựng một hệ thống có nhiều service nhỏ. Mỗi service phụ trách một nhiệm vụ riêng, không gom tất cả chức năng vào một ứng dụng lớn.

Các service phải có khả năng giao tiếp với nhau qua:

- **RESTful API**: giao tiếp đồng bộ, gửi request thì chờ response.
- **Message Queue**: giao tiếp bất đồng bộ, service này gửi sự kiện vào queue, service khác nhận và xử lý sau.

## 2. Mục Tiêu Của Đề Bài

Đề bài muốn sinh viên thể hiện các kiến thức về hệ thống phân tán:

- Tách ứng dụng thành nhiều service độc lập.
- Mỗi service quản lý một miền chức năng riêng.
- Các service giao tiếp với nhau qua mạng.
- Có luồng xử lý đồng bộ bằng REST API.
- Có luồng xử lý bất đồng bộ bằng Message Queue.
- Hệ thống có khả năng xử lý lỗi cơ bản.
- Có demo luồng nghiệp vụ liên service.

## 3. Yêu Cầu Bắt Buộc Trong Đề

Bảng đối chiếu nhanh:

| Yêu cầu | Giải thích |
|---|---|
| Ít nhất 3 microservice | Ví dụ User, Product, Order |
| RESTful API | Mỗi service có API tạo/đọc/sửa/xóa dữ liệu |
| Message Queue | Ít nhất một luồng nghiệp vụ dùng queue |
| Database tách biệt | Mỗi service nên có database riêng |
| Xử lý lỗi cơ bản | Retry, log lỗi, xử lý service không phản hồi |
| Demo liên service | Chứng minh các service phối hợp được |
| Báo cáo | Mô tả bài toán, kiến trúc, API, queue, demo |

## 4. Dự Án Này Chọn Bài Toán Gì?

Dự án `ecommerce-microservices` chọn bài toán **hệ thống bán hàng trực tuyến**.

Đây là một bài toán phù hợp với microservice vì có nhiều miền chức năng riêng:

- Người dùng.
- Sản phẩm.
- Đơn hàng.
- Tồn kho.
- Thông báo.

Nếu làm theo kiểu monolithic, tất cả chức năng nằm trong một ứng dụng. Còn trong dự án này, mỗi phần được tách thành service riêng để thể hiện kiến trúc microservice.

## 5. Tổng Quan Kiến Trúc Dự Án

Hệ thống gồm các thành phần chính:

```text
Client
  |
  v
API Gateway, Nginx
  |
  +-- User Service -------- users_db
  |
  +-- Product Service ----- products_db
  |
  +-- Order Service ------- orders_db
  |       |
  |       +-- publish event vào RabbitMQ
  |
  +-- Inventory Service --- inventory_db
          ^
          |
RabbitMQ --+-- Notification Service
```

Trong đó:

- Client không cần gọi trực tiếp từng service, mà có thể đi qua API Gateway.
- API Gateway route request đến service phù hợp.
- Order Service gọi Product Service bằng REST API để lấy thông tin sản phẩm.
- Order Service gửi event vào RabbitMQ khi tạo/cập nhật/hủy đơn hàng.
- Inventory Service nhận message để trừ hoặc hoàn kho.
- Notification Service nhận message để mô phỏng gửi thông báo.

## 6. Các Service Trong Dự Án

### 6.1. User Service

Vai trò:

- Đăng ký tài khoản.
- Đăng nhập.
- Tạo JWT token.
- Lấy thông tin user.
- Cập nhật user.
- Vô hiệu hóa user.

Database:

- `users_db`

API tiêu biểu:

```text
POST   /api/users/register
POST   /api/users/login
GET    /api/users/me
GET    /api/users/{id}
PUT    /api/users/{id}
DELETE /api/users/{id}
GET    /api/users
```

Kiến thức cần nắm:

- JWT là gì.
- Vì sao cần đăng nhập để lấy token.
- Role `admin` và `customer` dùng để làm gì.

### 6.2. Product Service

Vai trò:

- Tạo sản phẩm.
- Lấy danh sách sản phẩm.
- Tìm kiếm, lọc, phân trang.
- Cập nhật sản phẩm.
- Xóa mềm sản phẩm.

Database:

- `products_db`

API tiêu biểu:

```text
POST   /api/products
GET    /api/products
GET    /api/products/{id}
PUT    /api/products/{id}
DELETE /api/products/{id}
GET    /api/products/categories/list
```

Kiến thức cần nắm:

- Product Service quản lý dữ liệu sản phẩm riêng.
- Order Service không đọc trực tiếp database sản phẩm, mà gọi Product Service qua REST API.

### 6.3. Order Service

Vai trò:

- Tạo đơn hàng.
- Lưu snapshot sản phẩm trong đơn.
- Tính tổng tiền.
- Cập nhật trạng thái đơn hàng.
- Publish event vào RabbitMQ.

Database:

- `orders_db`

API tiêu biểu:

```text
POST   /api/orders
GET    /api/orders/{id}
GET    /api/orders/by-user/{user_id}
PATCH  /api/orders/{id}/status
DELETE /api/orders/{id}
GET    /api/orders
```

Kiến thức cần nắm:

- Đây là service trung tâm của luồng nghiệp vụ.
- Khi tạo order, service này gọi Product Service qua REST API.
- Sau khi tạo order, service này publish event `order.created` vào RabbitMQ.

### 6.4. Inventory Service

Vai trò:

- Quản lý tồn kho.
- Cập nhật số lượng tồn kho.
- Consume event `order.created` để trừ kho.
- Consume event `order.cancelled` để hoàn kho.

Database:

- `inventory_db`

API tiêu biểu:

```text
GET /api/inventory
GET /api/inventory/{product_id}
PUT /api/inventory/{product_id}
```

Kiến thức cần nắm:

- Inventory Service vừa có REST API, vừa có RabbitMQ consumer.
- Khi nhận event tạo đơn, service tự động trừ số lượng hàng.
- Khi nhận event hủy đơn, service hoàn lại tồn kho.

### 6.5. Notification Service

Vai trò:

- Lắng nghe các event liên quan đến order.
- Mô phỏng gửi email, SMS, push notification.
- Service này không có REST API chính, chủ yếu chạy consumer.

Queue:

- `notifications.all_order_events`

Routing key:

```text
order.*
```

Nghĩa là Notification Service nhận tất cả event bắt đầu bằng `order.`, ví dụ:

- `order.created`
- `order.confirmed`
- `order.shipped`
- `order.delivered`
- `order.cancelled`

### 6.6. API Gateway

Vai trò:

- Là cổng vào chung của hệ thống.
- Route request đến đúng service.
- Giấu địa chỉ nội bộ của từng service.
- Có thể thêm rate limit, log, timeout.

Công nghệ:

- Nginx

Ví dụ:

```text
/api/users     -> User Service
/api/products  -> Product Service
/api/orders    -> Order Service
/api/inventory -> Inventory Service
```

## 7. RESTful API Trong Dự Án Này

RESTful API được dùng cho giao tiếp đồng bộ.

Ví dụ khi client tạo đơn hàng:

```text
Client -> API Gateway -> Order Service
```

Bên trong Order Service lại gọi:

```text
Order Service -> Product Service
```

Mục đích:

- Kiểm tra sản phẩm có tồn tại không.
- Lấy giá sản phẩm.
- Lấy tên sản phẩm.
- Tính tổng tiền đơn hàng.

Đây là giao tiếp đồng bộ vì Order Service phải đợi Product Service trả về kết quả rồi mới tạo order tiếp.

## 8. Message Queue Trong Dự Án Này

Message Queue được dùng cho giao tiếp bất đồng bộ.

Công nghệ:

- RabbitMQ

Exchange:

```text
orders
```

Kiểu exchange:

```text
topic
```

Routing key:

| Routing key | Ý nghĩa | Consumer |
|---|---|---|
| `order.created` | Đơn hàng mới được tạo | Inventory, Notification |
| `order.confirmed` | Đơn hàng được xác nhận | Notification |
| `order.shipped` | Đơn hàng đang giao | Notification |
| `order.delivered` | Đơn hàng đã giao | Notification |
| `order.cancelled` | Đơn hàng bị hủy | Inventory, Notification |

## 9. Luồng Nghiệp Vụ Tạo Đơn Hàng

Luồng quan trọng nhất để bảo vệ là luồng tạo đơn hàng.

```text
1. Client gửi POST /api/orders.
2. API Gateway chuyển request đến Order Service.
3. Order Service đọc danh sách item trong request.
4. Order Service gọi Product Service để lấy thông tin từng product.
5. Product Service trả về tên, giá, trạng thái sản phẩm.
6. Order Service tính tổng tiền.
7. Order Service lưu order vào orders_db.
8. Order Service publish event order.created vào RabbitMQ.
9. Inventory Service consume event và trừ kho.
10. Notification Service consume event và log thông báo.
11. Client nhận response tạo order thành công.
```

Luồng này thể hiện cả hai hình thức giao tiếp:

- REST API: Order Service gọi Product Service.
- Message Queue: Order Service publish event cho Inventory/Notification.

## 10. Luồng Hủy Đơn Hàng

```text
1. Client gửi DELETE /api/orders/{id}.
2. Order Service đổi status order thành cancelled.
3. Order Service publish event order.cancelled.
4. Inventory Service consume event và hoàn kho.
5. Notification Service consume event và log thông báo hủy đơn.
```

Luồng này thể hiện việc message queue có thể dùng cho xử lý bất đồng bộ sau khi trạng thái order thay đổi.

## 11. Database Tách Biệt

Mỗi service chính có database riêng:

| Service | Database |
|---|---|
| User Service | `users_db` |
| Product Service | `products_db` |
| Order Service | `orders_db` |
| Inventory Service | `inventory_db` |

Ý nghĩa:

- Service nào quản lý dữ liệu của service đó.
- Service khác không nên đọc trực tiếp database của nhau.
- Nếu cần dữ liệu của service khác thì gọi API hoặc nhận event.

Ví dụ:

- Order Service không đọc `products_db` trực tiếp.
- Order Service gọi Product Service qua REST API.

## 12. Docker Compose Dùng Để Làm Gì?

Docker Compose dùng để chạy tất cả thành phần của hệ thống bằng một lệnh.

Các thành phần được chạy:

- User Service
- Product Service
- Order Service
- Inventory Service
- Notification Service
- 4 PostgreSQL database
- RabbitMQ
- API Gateway

Lệnh chạy:

```bash
docker compose up --build
```

Lệnh dừng:

```bash
docker compose down
```

Nếu muốn xóa cả data volume:

```bash
docker compose down -v
```

## 13. Demo Script Làm Gì?

File:

```text
test_flow.sh
```

Script này demo luồng end-to-end:

1. Chờ API Gateway sẵn sàng.
2. Đăng ký user.
3. Đăng nhập lấy token.
4. Tạo product.
5. Nhập tồn kho.
6. Tạo order.
7. Đợi Inventory Service trừ kho.
8. Kiểm tra tồn kho sau khi tạo order.
9. Cập nhật status order.
10. Lấy chi tiết order.
11. Lấy lịch sử order của user.
12. Health check các service.

Đây là bằng chứng quan trọng để nộp bài vì đề bài yêu cầu có demo luồng nghiệp vụ liên service.

## 14. Các Khái Niệm Cần Hiểu Để Bảo Vệ

### Microservice

Microservice là cách chia ứng dụng thành nhiều service nhỏ. Mỗi service làm một việc riêng và có thể triển khai độc lập.

Trong dự án này:

- User Service quản lý user.
- Product Service quản lý product.
- Order Service quản lý order.
- Inventory Service quản lý tồn kho.
- Notification Service quản lý thông báo.

### RESTful API

RESTful API là cách giao tiếp qua HTTP bằng các method như:

- `GET`: lấy dữ liệu.
- `POST`: tạo mới.
- `PUT`: cập nhật toàn bộ/thay thế.
- `PATCH`: cập nhật một phần.
- `DELETE`: xóa/hủy.

### Message Queue

Message Queue là cơ chế gửi message qua hàng đợi. Service gửi message không cần đợi service nhận xử lý xong.

Lợi ích:

- Giảm phụ thuộc trực tiếp giữa service.
- Xử lý bất đồng bộ.
- Nếu consumer tạm thời chưa sẵn sàng, message vẫn có thể nằm trong queue.

### RabbitMQ

RabbitMQ là message broker. Trong dự án này, RabbitMQ nhận event từ Order Service và phân phối cho Inventory/Notification Service.

### Exchange

Exchange là nơi nhận message từ producer và route message đến queue.

Dự án dùng:

```text
exchange: orders
type: topic
```

### Queue

Queue là hàng đợi lưu message cho consumer đọc.

Ví dụ:

```text
inventory.order.created
notifications.all_order_events
```

### Routing Key

Routing key là khóa dùng để exchange biết message nên đi vào queue nào.

Ví dụ:

```text
order.created
order.cancelled
order.shipped
```

### Synchronous Communication

Giao tiếp đồng bộ: service A gọi service B và phải đợi B trả về kết quả.

Ví dụ:

```text
Order Service -> Product Service
```

### Asynchronous Communication

Giao tiếp bất đồng bộ: service A gửi event vào queue, service B xử lý sau.

Ví dụ:

```text
Order Service -> RabbitMQ -> Inventory Service
```

### API Gateway

API Gateway là cổng vào duy nhất cho client. Nó route request đến các service bên trong.

Lợi ích:

- Client không cần biết từng service nằm ở đâu.
- Dễ quản lý routing, timeout, log, rate limit.

## 15. Dự Án Đã Đáp Ứng Đề Bài Ở Đâu?

| Yêu cầu đề bài | Dự án đáp ứng bằng cách nào |
|---|---|
| Ít nhất 3 microservice | Có 5 service |
| RESTful API | User/Product/Order/Inventory đều có API |
| Message Queue | RabbitMQ với luồng `order.created` |
| DB riêng | Mỗi service chính có PostgreSQL riêng |
| Service chạy độc lập | Mỗi service có Dockerfile riêng |
| Docker Compose | Có `docker-compose.yml` |
| API Gateway | Có Nginx Gateway |
| Demo liên service | Có `test_flow.sh` |
| Logging | Có logging trong service và consumer |

## 16. Điểm Cần Nói Khi Bảo Vệ

Nếu phải trình bày ngắn gọn, có thể nói:

```text
Dự án của em là hệ thống bán hàng trực tuyến theo kiến trúc microservice.
Hệ thống gồm User Service, Product Service, Order Service, Inventory Service và Notification Service.
Client gọi vào qua API Gateway Nginx.
Giao tiếp đồng bộ được thể hiện khi Order Service gọi Product Service bằng REST API để lấy thông tin sản phẩm.
Giao tiếp bất đồng bộ được thể hiện khi Order Service publish event order.created vào RabbitMQ.
Inventory Service consume event này để trừ kho, Notification Service consume để gửi thông báo.
Mỗi service chính có database PostgreSQL riêng, thể hiện tính độc lập dữ liệu của microservice.
Toàn bộ hệ thống được đóng gói bằng Docker Compose và có script test_flow.sh để demo luồng nghiệp vụ từ đăng ký user, tạo sản phẩm, nhập kho, tạo đơn, trừ kho và cập nhật trạng thái đơn.
```

## 17. Các Câu Hỏi Có Thể Bị Hỏi

### Câu 1: Vì sao cần Message Queue?

Vì không phải xử lý nào cũng cần làm ngay trong request. Khi tạo order, việc gửi thông báo và cập nhật tồn kho có thể xử lý bất đồng bộ. Message Queue giúp giảm phụ thuộc giữa Order Service với Inventory/Notification Service.

### Câu 2: REST API và Message Queue khác nhau như thế nào?

REST API là giao tiếp đồng bộ: gọi và đợi kết quả. Message Queue là giao tiếp bất đồng bộ: gửi message vào queue, consumer xử lý sau.

### Câu 3: Service nào là producer, service nào là consumer?

- Producer: Order Service.
- Consumer: Inventory Service và Notification Service.

### Câu 4: RabbitMQ exchange dùng loại gì?

Dự án dùng topic exchange tên `orders`. Routing key có dạng `order.created`, `order.cancelled`, `order.shipped`.

### Câu 5: Tại sao mỗi service có database riêng?

Để thể hiện tính độc lập của microservice. Mỗi service tự quản lý dữ liệu của mình, service khác muốn lấy dữ liệu thì gọi API hoặc nhận event, không đọc trực tiếp database của nhau.

### Câu 6: Nếu Product Service không phản hồi thì sao?

Order Service có timeout khi gọi Product Service. Nếu timeout thì trả HTTP 504, nếu không kết nối được thì trả HTTP 503.

### Câu 7: Nếu message xử lý lỗi thì sao?

Consumer có `basic_nack`. Message lỗi có thể được requeue để retry. Tuy nhiên đây là phần có thể cải thiện thêm bằng dead-letter queue và retry limit.

### Câu 8: Dự án còn hạn chế gì?

Một số hạn chế:

- Chưa có idempotency cho consumer.
- Dead-letter queue chưa hoàn chỉnh.
- Auth chưa áp dụng đồng đều cho Product/Inventory/Order.
- Publish event fail có thể làm lệch dữ liệu.
- Chưa có centralized logging/tracing.

## 18. Thứ Tự Nên Học Để Hiểu Dự Án

Nên đọc theo thứ tự:

1. Đọc `README.md` để nắm tổng quan.
2. Đọc `docker-compose.yml` để biết hệ thống gồm những container nào.
3. Đọc `api-gateway/nginx.conf` để hiểu routing.
4. Đọc `user-service/app/main.py` để hiểu auth/JWT.
5. Đọc `product-service/app/main.py` để hiểu CRUD sản phẩm.
6. Đọc `order-service/app/main.py` để hiểu luồng tạo đơn.
7. Đọc `order-service/app/publisher.py` để hiểu publish RabbitMQ.
8. Đọc `inventory-service/app/consumer.py` để hiểu consume và trừ kho.
9. Đọc `notification-service/app/main.py` để hiểu consume notification.
10. Đọc `test_flow.sh` để hiểu demo end-to-end.

## 19. Cần Chuẩn Bị Gì Cho Báo Cáo

Báo cáo nên có:

- Mô tả bài toán ecommerce.
- Sơ đồ kiến trúc tổng quan.
- Bảng mô tả các microservice.
- Bảng REST API.
- Bảng RabbitMQ exchange/queue/routing key.
- Sequence diagram luồng tạo order.
- Ảnh kết quả chạy Docker Compose.
- Ảnh kết quả chạy `test_flow.sh`.
- Ảnh RabbitMQ Management UI.
- Nhận xét ưu điểm, hạn chế, hướng phát triển.

## 20. Kết Luận

Dự án này phù hợp với Chủ đề 4 vì đã thể hiện được:

- Kiến trúc microservice.
- RESTful API cho giao tiếp đồng bộ.
- RabbitMQ cho giao tiếp bất đồng bộ.
- Database tách biệt theo service.
- Docker Compose để triển khai nhiều service.
- Demo luồng nghiệp vụ liên service.

Để bảo vệ tốt, cần nắm chắc luồng tạo đơn hàng, vai trò của RabbitMQ, cách các service tách dữ liệu, và các hạn chế hiện tại của hệ thống.

