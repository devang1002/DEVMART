# Software Requirements Specification (SRS)
## Multi-Vendor E-Commerce Marketplace Platform
**Document Version:** 1.0  
**Baseline BRD:** Multi-Vendor E-Commerce Marketplace (Amazon / Flipkart / Myntra Model)  
**Target Stack:** React.js (Frontend), Node.js (Modular Monolith API), PostgreSQL (Relational DB), Redis (Cache/Queues)

---

## 1. Introduction

### 1.1 Purpose
This Software Requirements Specification (SRS) defines the functional and non-functional requirements for the Multi-Vendor E-Commerce Marketplace Platform. It translates the high-level business vision established in the BRD into concrete software engineering specifications for developers, database architects, and UI/UX engineers.

### 1.2 Scope of the System
The platform consists of three core applications running against a centralized modular backend:
1. **Customer Storefront:** Public marketplace for product discovery, multi-seller cart management, unified checkout, payment, tracking, returns, and reviews.
2. **Seller Portal:** Secure multi-user portal for merchant onboarding, KYC, catalog management, inventory tracking, order fulfillment, shipping generation, and settlement reconciliation.
3. **Super Admin Platform:** Centralized command center for seller vetting, catalog moderation, commission rule configuration, master order oversight, financial settlement execution, CMS, and RBAC governance.

### 1.3 Core Engineering Philosophy: Master-to-Seller Order Splitting
Unlike single-vendor stores, this system decouples the Customer's checkout experience from the Seller's fulfillment execution:
- **Customer View:** Experiences a single seamless transaction with one Cart, one unified Payment, and one Master Order identifier.
- **Fulfillment View:** The platform transactional layer splits the Master Order into distinct **Seller Orders**. Each seller receives an isolated order package containing only their items, calculates seller-specific shipping/tax, and fulfills items independently.
- **Financial View:** Marketplace commission is automatically deducted per item line, routing net receivables into a pending seller settlement ledger.

```mermaid
flowchart TD
    Customer([Customer]) -->|Adds Items from Multiple Sellers| Cart[Shopping Cart]
    Cart -->|Unified Payment| MasterOrder[Master Order #100001]
    
    subgraph OrderSplittingEngine [Marketplace Order Splitting & Commission Engine]
        MasterOrder -->|Split by seller_id| SellerOrderA[Seller Order #100001-A<br/>Seller Alpha]
        MasterOrder -->|Split by seller_id| SellerOrderB[Seller Order #100001-B<br/>Seller Beta]
    end

    SellerOrderA --> ItemsA[Items 1 & 2<br/>Commission: 12%<br/>Fulfillment: Seller Alpha]
    SellerOrderB --> ItemsB[Item 3<br/>Commission: 8%<br/>Fulfillment: Seller Beta]

    ItemsA --> AWB_A[Shipment & Tracking A]
    ItemsB --> AWB_B[Shipment & Tracking B]

    AWB_A --> DeliveryA[Delivered]
    AWB_B --> DeliveryB[Delivered]

    DeliveryA --> SettlementA[Settlement Ledger A: Net Payout]
    DeliveryB --> SettlementB[Settlement Ledger B: Net Payout]
```

---

## 2. Overall Description

### 2.1 Product Perspective
The marketplace operates as a **Modular Monolith** in Node.js with strict domain boundaries. This structure guarantees high transaction velocity, simplified ACID multi-table operations across orders and ledger balances, and zero premature microservice network latency while ensuring clean service interfaces for future decoupling.

```mermaid
graph TD
    subgraph Clients [Client Layer - Responsive React]
        Storefront[Customer Storefront Web / PWA]
        SellerApp[Seller Portal Web]
        AdminApp[Super Admin Dashboard]
    end

    subgraph Gateway [API Gateway & Security Layer]
        ReverseProxy[Nginx / Cloudflare CDN]
        RateLimiter[Redis Rate Limiter & Token Bucket]
        AuthGuard[JWT Auth / RBAC Middleware]
    end

    subgraph CoreBackend [Node.js Modular Monolith]
        AuthMod[Auth & Identity Module]
        CatalogMod[Catalog & Search Module]
        CartMod[Cart & Pricing Module]
        OrderMod[Order Splitting & State Engine]
        PaymentMod[Payment Gateway Abstraction]
        CommissionMod[Commission & Ledger Engine]
        ShippingMod[Logistics & Shipping Aggregator]
        SettlementMod[Seller Payout & Settlement Service]
        NotificationMod[Event & Notification Worker]
    end

    subgraph DataPersistence [Persistence & Caching]
        PostgreSQL[(PostgreSQL Relational DB)]
        RedisCache[(Redis Cache & BullMQ)]
        S3Storage[(S3-Compatible Object Store)]
    end

    Storefront --> ReverseProxy
    SellerApp --> ReverseProxy
    AdminApp --> ReverseProxy

    ReverseProxy --> RateLimiter --> AuthGuard
    AuthGuard --> CoreBackend

    CoreBackend --> PostgreSQL
    CoreBackend --> RedisCache
    CoreBackend --> S3Storage
```

### 2.2 User Personas & Characteristics
1. **Shopper (Guest / Registered Customer):** Expects sub-second page loads, intuitive search, faceted filters, transparent delivery dates, secure UPI/Card checkout, and real-time order tracking.
2. **Merchant / Seller Staff:** Ranges from single-person proprietors to multi-employee businesses. Requires rapid product creation, barcode/SKU tracking, bulk inventory updates, printable GST invoices, and crystal-clear settlement reports.
3. **Platform Operator (Super Admin & Operations Staff):** Focuses on catalog quality, seller compliance, dispute resolution, platform profitability, commission fee tuning, and fraud mitigation.

---

## 3. Detailed Functional Requirements

### 3.1 Authentication & Security (AUTH)
- **AUTH-01 (Multi-Realm Authentication):** System shall support distinct authentication contexts for Customers, Sellers, and Admins via secure, HTTP-only JWTs (short-lived Access Token + long-lived Refresh Token with rotation).
- **AUTH-02 (Customer Login Options):** Email + Password and Mobile + OTP (India-first SMS/WhatsApp gateway integration).
- **AUTH-03 (Seller & Staff RBAC):** Fine-grained permission verification on every REST API invocation (enforced at service layer).
- **AUTH-04 (Security Compliance):** Bcrypt password hashing (cost factor 12), OWASP Top 10 mitigation, SQL-injection prevention via parameterized ORM/query builder, rate limiting per IP/User, and input sanitization via Zod/Joi.

### 3.2 Seller Onboarding & KYC Lifecycle (SELLER)
- **SELLER-01 (Self-Registration):** Captures business legal name, trade name, business type (Proprietorship, Partnership, Pvt Ltd, LLP), registered address, and primary contact.
- **SELLER-02 (India Tax Compliance):** Validates GSTIN, PAN, and TAN. Enforces GSTIN verification against standard format.
- **SELLER-03 (Bank Account Verification):** Captures Beneficiary Name, Account Number, IFSC, and Bank Name. Supports penny-drop verification via payment provider.
- **SELLER-04 (Document Upload):** Secure upload of PAN card, GST Certificate, Cancelled Cheque, and Address Proof to private S3 bucket with signed URL access.
- **SELLER-05 (Approval State Machine):**
  $$\text{Draft} \longrightarrow \text{Submitted} \longrightarrow \text{Under Review} \longrightarrow \text{Approved} \mid \text{Rejected} \mid \text{Suspended}$$

### 3.3 Dynamic Catalog & Product Management (CATALOG)
- **CAT-01 (Hierarchical Categories):** Supports arbitrary-depth category trees (e.g., Electronics > Audio > Wireless Earbuds).
- **CAT-02 (Dynamic Category Attributes):** Categories specify schema definitions (e.g., Fashion requires Size, Color, Fabric; Electronics requires RAM, Storage, Battery).
- **CAT-03 (Product Variants):** Matrix variant generator based on dynamic attributes (e.g., Color $\times$ Size). Each variant maintains individual SKU, barcode, price, MRP, and stock.
- **CAT-04 (Seller Product Isolation):** Every product and variant is strictly bound to a `seller_id`.
- **CAT-05 (Product Moderation Workflow):** New products and major price/image edits enter `Under Review` queue for Super Admin approval before appearing on the public storefront.

### 3.4 Inventory & Concurrency Management (INVENTORY)
- **INV-01 (Stock States):** Tracks `available_quantity`, `reserved_quantity`, and `low_stock_threshold`.
- **INV-02 (Atomic Stock Reservation):** When a customer initiates checkout/payment, stock is reserved using PostgreSQL row-level locks (`SELECT ... FOR UPDATE`):
  $$\text{available\_quantity} = \text{available\_quantity} - N, \quad \text{reserved\_quantity} = \text{reserved\_quantity} + N$$
- **INV-03 (Reservation Timeout):** If payment is not completed within 15 minutes, a Redis/BullMQ delayed job automatically releases reserved stock back to `available_quantity`.
- **INV-04 (Inventory Audit Trail):** Every stock delta (Sale, Cancellation, Return, Manual Restock, Damage) creates an immutable `inventory_transactions` record.

### 3.5 Cart & Master Order Splitting (ORDER)
- **ORD-01 (Multi-Seller Cart):** Customers can combine products from arbitrary sellers into a single cart. Cart groups items by seller with independent shipping rates.
- **ORD-02 (Atomic Master Order Creation):** Upon payment verification, the system executes an atomic transaction creating:
  1. One `master_orders` record (customer total, payment reference, shipping address).
  2. Multiple `seller_orders` records (one per unique `seller_id` present in cart).
  3. Associated `order_items` linked to their respective `seller_order_id`.
- **ORD-03 (Isolated Seller Order Lifecycle):**
  $$\text{Payment Confirmed} \longrightarrow \text{Order Accepted} \longrightarrow \text{Packed} \longrightarrow \text{Shipped} \longrightarrow \text{Out for Delivery} \longrightarrow \text{Delivered}$$
  Sellers can only view, update, and generate invoices for their own `seller_orders`.

### 3.6 Commission & Settlement Engine (FINANCE)
- **FIN-01 (Configurable Commission Hierarchy):** Priority-based commission calculation:
  1. Product-specific override
  2. Seller-specific agreement
  3. Category-level rule (e.g., Fashion 12%, Consumer Electronics 6%)
  4. Platform default rate
- **FIN-02 (Commission Line Calculation):**
  $$\text{Commission Amount} = (\text{Item Price} \times \text{Quantity}) \times \text{Commission Rate} + \text{Fixed Fee}$$
  $$\text{GST on Commission} = \text{Commission Amount} \times 18\%$$
  $$\text{Net Seller Payable} = \text{Item Subtotal} - (\text{Commission Amount} + \text{GST on Commission}) - \text{TCS/TDS}$$
- **FIN-03 (Settlement Lifecycle):**
  1. Order delivered $\rightarrow$ Enters return window escrow (e.g., 7 days).
  2. Return window expires without dispute $\rightarrow$ Amount moves from `On Hold` to `Eligible for Settlement`.
  3. Scheduled payout batch (e.g., weekly or T+3) creates a `seller_settlements` record and triggers bank transfer via Payout API.

### 3.7 Shipping, Tracking & Logistics (LOGISTICS)
- **LOG-01 (Shipping Architecture):** Pluggable adapter pattern supporting multi-carrier aggregators (Shiprocket, Delhivery, Bluedart).
- **LOG-02 (AWB & Label Generation):** Seller generates shipping label and manifest directly from Seller Portal with automated Air Waybill (AWB) assignment.
- **LOG-03 (Customer Tracking):** Unified tracking timeline consuming webhook events from courier APIs.

### 3.8 Returns, Cancellations & Refunds (RETURNS)
- **RET-01 (Order Cancellation):** Allowed prior to `Shipped` status. Triggers automated instant refund for online payments and releases reserved inventory.
- **RET-02 (Return Request):** Allowed within category-specific return window after `Delivered`. Customer submits reason and photographic proof.
- **RET-03 (Seller Inspection & Refund):** Upon return pickup and physical inspection by seller, refund is dispatched to original payment source or customer wallet.

---

## 4. Non-Functional Requirements (NFR)

| ID | Category | Requirement Specification |
| :--- | :--- | :--- |
| **NFR-01** | **Performance** | Homepage and PLP initial render $< 1.2\text{s}$ (LCP); API P95 latency $< 150\text{ms}$. |
| **NFR-02** | **Availability** | 99.9% uptime target with automated health checks and zero-downtime rolling deploys. |
| **NFR-03** | **Scalability** | Horizontal stateless backend scaling; DB read replicas for catalog queries; Redis caching. |
| **NFR-04** | **Data Isolation** | Multi-tenant data segregation verified at DB repository layer; zero cross-seller visibility. |
| **NFR-05** | **ACID Compliance** | Financial ledgers, stock allocation, and order splitting execute inside strict DB transactions. |
| **NFR-06** | **Security** | HTTPS/TLS 1.3, CSP headers, rate-limiting on auth endpoints, salted password hashing. |
| **NFR-07** | **Auditability** | Complete audit logging of all admin actions, seller status changes, and payout disbursements. |
| **NFR-08** | **Responsiveness** | Responsive fluid layout across 320px (Mobile) up to 4K Ultrawide screens. |
