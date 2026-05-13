# OrderFlow — Scalable Order & Inventory Management System

A production-grade backend system that processes orders in real-time using event-driven architecture on AWS.

## Architecture

```
Client Request
      ↓
Express REST API
      ↓
Redis Cache
      ↓
DynamoDB (Products & Orders)
      ↓
SQS Queue
      ↓
Lambda Worker
      ↓
SES Email Notification
```

## Tech Stack

| Layer | Technology |
|---|---|
| Runtime | Node.js + TypeScript |
| Framework | Express.js |
| Database | AWS DynamoDB |
| Cache | Redis (Redis Cloud) |
| Queue | AWS SQS |
| Worker | AWS Lambda |
| Notifications | AWS SES |
| Monitoring | AWS CloudWatch |

## Features

- **Real-time order processing** via SQS message queue
- **Redis cache-aside pattern** for fast product lookups
- **Async inventory deduction** via Lambda worker
- **Email notifications** on order confirmation or failure
- **Distributed architecture** — API and worker are fully decoupled
- **Auto-retry** on failed orders via SQS

## Project Structure

```
src/
 ├── api/
 │    ├── controllers/
 │    │    ├── order.controller.ts
 │    │    └── product.controller.ts
 │    └── routes/
 │         ├── order.routes.ts
 │         └── product.routes.ts
 ├── cache/
 │    └── redis.service.ts
 ├── db/
 │    └── dynamodb.client.ts
 ├── middleware/
 │    └── errorHandler.ts
 ├── notifications/
 │    └── ses.service.ts
 ├── queues/
 │    └── sqs.service.ts
 ├── services/
 │    ├── order.service.ts
 │    └── product.service.ts
 ├── utils/
 │    └── logger.ts
 ├── workers/
 │    └── orderProcessor.lambda.ts
 └── app.ts
index.ts
```

## API Endpoints

### Products

| Method | Endpoint | Description |
|---|---|---|
| POST | `/products` | Create a new product |
| GET | `/products/:id` | Get product by ID |
| PATCH | `/products/:id/inventory` | Update inventory count |

### Orders

| Method | Endpoint | Description |
|---|---|---|
| POST | `/orders` | Place a new order |

## Order Flow

1. Client sends `POST /orders`
2. API validates stock (Redis → DynamoDB fallback)
3. Order saved to DynamoDB with status `processing`
4. Order message pushed to SQS queue
5. API returns `{ orderId, status: "processing" }` immediately
6. Lambda worker picks up message from SQS
7. Inventory deducted in DynamoDB
8. Order status updated to `confirmed` or `failed`
9. Confirmation email sent via SES

## AWS Services Used

| Service | Purpose |
|---|---|
| DynamoDB | Store products and orders |
| SQS | Decouple order placement from processing |
| Lambda | Serverless order processor worker |
| SES | Send order confirmation emails |
| CloudWatch | Lambda logs and monitoring |

## Setup & Installation

### Prerequisites

- Node.js 18+
- AWS Account with IAM credentials
- Redis instance (Redis Cloud free tier works)

### Installation

```bash
git clone https://github.com/your-username/orderflow.git
cd orderflow
npm install
```

### Environment Variables

Create a `.env` file in the root:

```env
PORT=3000

# AWS
AWS_REGION=us-east-1
AWS_ACCESS_KEY_ID=your_access_key
AWS_SECRET_ACCESS_KEY=your_secret_key

# DynamoDB
DYNAMODB_PRODUCTS_TABLE=Products
DYNAMODB_ORDERS_TABLE=Orders

# Redis
REDIS_HOST=your_redis_host
REDIS_PORT=your_redis_port
REDIS_PASSWORD=your_redis_password

# SQS
SQS_ORDER_QUEUE_URL=https://sqs.us-east-1.amazonaws.com/your_account_id/OrderQueue

# SES
SES_FROM_EMAIL=your_verified_email@gmail.com
```

### DynamoDB Tables

Create two tables in AWS DynamoDB:

**Products Table**
- Table name: `Products`
- Partition key: `productId` (String)

**Orders Table**
- Table name: `Orders`
- Partition key: `orderId` (String)

### Run Locally

```bash
npm run dev
```

### Deploy Lambda Worker

1. Go to AWS Lambda → Create function → `OrderProcessor`
2. Runtime: Node.js 22.x
3. Paste the compiled worker code into the inline editor
4. Add environment variables in Lambda configuration:
   - `DYNAMODB_ORDERS_TABLE` = `Orders`
   - `DYNAMODB_PRODUCTS_TABLE` = `Products`
   - `SES_FROM_EMAIL` = your verified email
5. Attach IAM policies: `AmazonDynamoDBFullAccess`, `AmazonSQSFullAccess`, `AmazonSESFullAccess`
6. Add SQS trigger pointing to `OrderQueue`

## Sample Requests

### Create Product

```bash
curl -X POST http://localhost:3000/products \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Nike Air Max",
    "price": 1299,
    "inventoryCount": 50
  }'
```

### Place Order

```bash
curl -X POST http://localhost:3000/orders \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-001",
    "productId": "your-product-id",
    "quantity": 2,
    "userEmail": "your-verified-email@gmail.com"
  }'
```

**Dinesh Kumar Vadala**  
[GitHub](https://github.com/your-username) · [LinkedIn](https://linkedin.com/in/your-profile)
