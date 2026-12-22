# RESTful API Specification (v1)
## Multi-Vendor E-Commerce Marketplace Platform
**Base URL:** `https://api.marketplace.domain/api/v1`  
**Protocol:** HTTPS | Content-Type: `application/json`  
**Authentication:** `Authorization: Bearer <access_token>`

---

## 1. Global Conventions & Standards

### 1.1 Standard JSON Response Envelopes
Every API response adheres to a predictable structure:

```json
// Success Response (HTTP 200 / 201)
{
  "success": true,
  "data": { ... },
  "meta": {
    "page": 1,
    "limit": 20,
    "total": 142,
    "totalPages": 8
  }
}

// Error Response (HTTP 4xx / 5xx)
{
  "success": false,
  "error": {
    "code": "INSUFFICIENT_STOCK",
    "message": "Only 2 items remain in stock for selected variant.",
    "details": [
      { "field": "quantity", "issue": "Requested 5, available 2" }
    ]
  }
}
```

### 1.2 HTTP Status Code Matrix
- `200 OK`: Request succeeded.
- `201 Created`: Resource successfully created.
- `400 Bad Request`: Malformed payload or validation error.
- `401 Unauthorized`: Missing or invalid JWT access token.
- `403 Forbidden`: Authenticated user lacks required RBAC permission or cross-tenant access attempted.
- `404 Not Found`: Resource does not exist.
- `409 Conflict`: Business rule violation (e.g., duplicate SKU, concurrent stock change).
- `422 Unprocessable Entity`: Semantic validation failure.
- `500 Internal Server Error`: Unhandled server exception.

---

## 2. API Endpoints by Domain

### 2.1 Authentication & Profile (`/auth`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/customer/register` | Public | Register new customer account (email or phone). |
| `POST` | `/auth/customer/login` | Public | Authenticate customer via password or OTP. |
| `POST` | `/auth/seller/register` | Public | Initial self-registration for new seller organization. |
| `POST` | `/auth/seller/login` | Public | Authenticate seller user into their organization context. |
| `POST` | `/auth/admin/login` | Public | Authenticate platform super admin or internal staff. |
| `POST` | `/auth/refresh-token` | Public | Exchange refresh token for fresh access token (with rotation). |
| `POST` | `/auth/logout` | Authenticated | Invalidate refresh token in Redis blacklist. |
| `GET`  | `/auth/me` | Authenticated | Return authenticated user context, permissions, and profile. |

---

### 2.2 Seller Onboarding & KYC (`/sellers`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET`  | `/sellers/profile` | Seller Admin | Retrieve authenticated seller organization details. |
| `PUT`  | `/sellers/profile` | Seller Admin | Update business contact, pickup address, logo/banner. |
| `POST` | `/sellers/documents` | Seller Admin | Upload KYC document (GST, PAN, Cheque) to secure storage. |
| `GET`  | `/sellers/documents` | Seller Admin | List status of uploaded documents. |
| `POST` | `/sellers/bank-account` | Seller Admin | Register primary settlement bank account. |
| `POST` | `/sellers/submit-for-review` | Seller Admin | Transition status from `DRAFT` to `SUBMITTED`. |
| `GET`  | `/admin/sellers` | Seller Manager | Query all sellers with filters (status, gstin, date). |
| `GET`  | `/admin/sellers/:id` | Seller Manager | Get complete seller dossier including KYC docs and bank. |
| `PATCH`| `/admin/sellers/:id/status` | Seller Manager | Approve, Reject (with reason), or Suspend seller. |

---

### 2.3 Product Catalog & Categories (`/categories`, `/products`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET`  | `/categories` | Public | Get hierarchical category tree. |
| `GET`  | `/categories/:slug/attributes` | Public | Get dynamic attribute schema for category (e.g. sizes, colors). |
| `POST` | `/admin/categories` | Product Admin | Create category with default commission rate and GST rate. |
| `GET`  | `/products` | Public | Storefront PLP: Search, faceted filters (category, brand, price, rating, attributes), sorting, pagination. |
| `GET`  | `/products/:slug` | Public | Storefront PDP: Product details, all variants, stock status, seller info, reviews summary. |
| `GET`  | `/seller/products` | Seller Product | List all products belonging to authenticated seller. |
| `POST` | `/seller/products` | Seller Product | Create product master, specify variants, and upload images. |
| `PUT`  | `/seller/products/:id` | Seller Product | Update product details. Triggers re-moderation if sensitive fields change. |
| `PATCH`| `/seller/products/:id/status` | Seller Product | Activate or deactivate product. |
| `GET`  | `/admin/products/moderation-queue` | Product Admin | List products awaiting review. |
| `PATCH`| `/admin/products/:id/moderate` | Product Admin | Approve or Reject product with feedback comments. |

---

### 2.4 Inventory Management (`/inventory`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET`  | `/seller/inventory` | Seller Inventory | View variant stock levels, reserved units, and low-stock alerts. |
| `PATCH`| `/seller/inventory/:variantId` | Seller Inventory | Manually restock or adjust quantity (logs to `inventory_transactions`). |
| `GET`  | `/seller/inventory/:variantId/history`| Seller Inventory | View immutable audit trail of stock adjustments and order deductions. |

---

### 2.5 Shopping Cart (`/cart`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET`  | `/cart` | Customer/Guest | Retrieve active cart with seller-wise item grouping and delivery calculation. |
| `POST` | `/cart/items` | Customer/Guest | Add product variant to cart (checks real-time stock availability). |
| `PATCH`| `/cart/items/:itemId` | Customer/Guest | Update item quantity. |
| `DELETE`| `/cart/items/:itemId` | Customer/Guest | Remove item from cart. |
| `POST` | `/cart/merge` | Customer | Merge guest session cart into customer cart upon login. |

---

### 2.6 Checkout, Payment & Master Order Splitting (`/checkout`, `/orders`)

#### Step 1: Checkout Session & Stock Reservation
`POST /api/v1/checkout/session` (Customer)
- **Request Payload:**
  ```json
  {
    "shippingAddressId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "billingAddressId": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "couponCode": "FESTIVE10"
  }
  ```
- **Backend Action:**
  1. Runs `SELECT ... FOR UPDATE` on all cart variants.
  2. Verifies stock and reserves items (`available = available - Qty`, `reserved = reserved + Qty`).
  3. Groups items by `seller_id`, calculates shipping fee per seller and overall tax.
  4. Returns payment gateway payload (e.g. Razorpay/Stripe Order ID).

#### Step 2: Payment Verification & Atomic Order Creation
`POST /api/v1/checkout/verify-payment` (Customer)
- **Request Payload:**
  ```json
  {
    "gatewayOrderId": "order_EKf34gl75",
    "gatewayPaymentId": "pay_2938472918",
    "signature": "e2c349a785f8...b7a9e2"
  }
  ```
- **Backend Transaction:**
  1. Validates cryptographic HMAC signature.
  2. Inserts `master_orders` record.
  3. Splits into discrete `seller_orders` rows.
  4. Inserts `order_items` with calculated commission lines.
  5. Clears shopping cart.
  6. Emits asynchronous event `ORDER_PLACED` for seller notifications and invoice jobs.

#### Step 3: Order Retrieval & Management Endpoints

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET`  | `/customer/orders` | Customer | List customer order history. |
| `GET`  | `/customer/orders/:masterOrderNumber` | Customer | Detailed view of Master Order with fulfillment progress per seller order. |
| `POST` | `/customer/orders/:masterOrderNumber/cancel` | Customer | Request cancellation of order items (prior to dispatch). |
| `GET`  | `/seller/orders` | Seller Order | Query seller orders filtered by status (`ORDER_CONFIRMED`, `PACKED`, `SHIPPED`). |
| `GET`  | `/seller/orders/:sellerOrderId` | Seller Order | Get isolated order details, customer shipping address, and printable packing slip. |
| `PATCH`| `/seller/orders/:sellerOrderId/pack` | Seller Order | Mark order as `PACKED` and generate invoice. |
| `POST` | `/seller/orders/:sellerOrderId/shipment` | Seller Order | Request courier pickup, allocate AWB, generate shipping label. |
| `GET`  | `/admin/orders` | Order Admin | Global inspector of all master and seller orders across platform. |

---

### 2.7 Commissions & Seller Settlement (`/commissions`, `/settlements`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET`  | `/admin/commissions/rules` | Finance Admin | List all active commission rules. |
| `POST` | `/admin/commissions/rules` | Finance Admin | Create rule (e.g., Category: Footwear, Commission: 12%, Fixed: ₹10). |
| `GET`  | `/seller/finances/overview` | Seller Finance | Get pending earnings, escrow balance, commission deductions, and settled payouts. |
| `GET`  | `/seller/finances/settlements`| Seller Finance | List past settlement disbursements with bank reference numbers. |
| `GET`  | `/admin/settlements/pending` | Finance Admin | View eligible seller payouts past return escrow window. |
| `POST` | `/admin/settlements/batches` | Finance Admin | Generate weekly settlement payout batch. |
| `POST` | `/admin/settlements/batches/:batchId/disburse` | Finance Admin | Trigger bank payout via payment provider payout API. |

---

### 2.8 Logistics & Tracking (`/logistics`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/webhooks/courier-tracking` | Public (Signed) | Courier webhook endpoint receiving real-time tracking events (In-Transit, Delivered). |
| `GET`  | `/track/:awb` | Public | Live tracking timeline for shipments. |

---

### 2.9 Returns & Customer Reviews (`/returns`, `/reviews`)

| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/returns/request` | Customer | Submit return request for delivered item within return window. |
| `GET`  | `/seller/returns` | Seller Support | List return requests and incoming return shipments. |
| `PATCH`| `/seller/returns/:id/inspect` | Seller Support | Mark item received: Accept (triggers refund) or Reject (with photo proof). |
| `POST` | `/products/:id/reviews` | Customer | Post rating and review for verified purchased product. |
| `GET`  | `/products/:id/reviews` | Public | Retrieve verified reviews with pagination. |
| `PATCH`| `/admin/reviews/:id/moderate` | Customer Support| Approve or remove flagged reviews. |
