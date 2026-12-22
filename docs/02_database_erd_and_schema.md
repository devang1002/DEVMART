# Database Schema & Entity-Relationship Model (PostgreSQL)
## Multi-Vendor E-Commerce Marketplace Platform
**Database Engine:** PostgreSQL 15+ / 16+  
**Architecture:** Relational Multi-Vendor Schema with Seller-Level Data Isolation  
**Primary Key Convention:** UUIDv7 (time-ordered UUIDs) or BIGSERIAL for high-throughput append tables

---

## 1. Entity-Relationship Overview

```mermaid
erDiagram
    USERS ||--o| CUSTOMERS : "is a"
    USERS ||--o{ SELLER_USERS : "belongs to"
    SELLERS ||--o{ SELLER_USERS : "employs"
    SELLERS ||--o{ SELLER_DOCUMENTS : "submits"
    SELLERS ||--o{ SELLER_BANK_ACCOUNTS : "has"
    SELLERS ||--o{ PRODUCTS : "owns"
    SELLERS ||--o{ SELLER_ORDERS : "fulfills"
    SELLERS ||--o{ SELLER_SETTLEMENTS : "receives"

    CATEGORIES ||--o{ CATEGORIES : "parent-child"
    CATEGORIES ||--o{ CATEGORY_ATTRIBUTES : "defines"
    CATEGORIES ||--o{ PRODUCTS : "classifies"
    BRANDS ||--o{ PRODUCTS : "brands"

    PRODUCTS ||--o{ PRODUCT_VARIANTS : "has"
    PRODUCTS ||--o{ PRODUCT_IMAGES : "has"
    PRODUCT_VARIANTS ||--o{ PRODUCT_ATTRIBUTE_VALUES : "has"
    PRODUCT_VARIANTS ||--|| INVENTORY : "tracks"
    INVENTORY ||--o{ INVENTORY_TRANSACTIONS : "logs"

    CUSTOMERS ||--o{ CUSTOMER_ADDRESSES : "maintains"
    CUSTOMERS ||--o| CARTS : "owns"
    CARTS ||--o{ CART_ITEMS : "contains"
    PRODUCT_VARIANTS ||--o{ CART_ITEMS : "referenced by"

    CUSTOMERS ||--o{ MASTER_ORDERS : "places"
    MASTER_ORDERS ||--o{ SELLER_ORDERS : "splits into"
    SELLER_ORDERS ||--o{ ORDER_ITEMS : "contains"
    PRODUCT_VARIANTS ||--o{ ORDER_ITEMS : "includes"

    MASTER_ORDERS ||--o{ PAYMENTS : "paid via"
    PAYMENTS ||--o{ REFUNDS : "refunds"
    
    ORDER_ITEMS ||--o| COMMISSION_RECORDS : "generates"
    SELLER_SETTLEMENTS ||--o{ SETTLEMENT_ITEMS : "aggregates"
    COMMISSION_RECORDS ||--o| SETTLEMENT_ITEMS : "settles"

    SELLER_ORDERS ||--o{ SHIPMENTS : "dispatches"
    SHIPMENTS ||--o{ SHIPMENT_TRACKING_EVENTS : "tracks"

    SELLER_ORDERS ||--o{ RETURNS : "requests"
    RETURNS ||--o{ RETURN_ITEMS : "contains"

    CUSTOMERS ||--o{ REVIEWS : "writes"
    PRODUCTS ||--o{ REVIEWS : "receives"
    COUPONS ||--o{ COUPON_USAGES : "tracked by"
```

---

## 2. Core Relational Tables & PostgreSQL DDL

### 2.1 Identity, RBAC & Customer Management

```sql
-- Enable necessary extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- User Authentication & Unified Identity
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    phone VARCHAR(20) UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100),
    user_type VARCHAR(30) NOT NULL CHECK (user_type IN ('CUSTOMER', 'SELLER_USER', 'ADMIN_STAFF', 'SUPER_ADMIN')),
    is_active BOOLEAN DEFAULT TRUE,
    is_email_verified BOOLEAN DEFAULT FALSE,
    is_phone_verified BOOLEAN DEFAULT FALSE,
    last_login_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);
CREATE INDEX idx_users_type ON users(user_type);

-- Customer Profiles
CREATE TABLE customers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    avatar_url VARCHAR(500),
    gender VARCHAR(20),
    date_of_birth DATE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Customer Addresses
CREATE TABLE customer_addresses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    address_type VARCHAR(20) DEFAULT 'HOME' CHECK (address_type IN ('HOME', 'WORK', 'OTHER')),
    recipient_name VARCHAR(150) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    alternate_phone VARCHAR(20),
    street_address_line1 VARCHAR(255) NOT NULL,
    street_address_line2 VARCHAR(255),
    landmark VARCHAR(150),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    country VARCHAR(100) DEFAULT 'India',
    is_default_shipping BOOLEAN DEFAULT FALSE,
    is_default_billing BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_customer_addresses_customer ON customer_addresses(customer_id);
CREATE INDEX idx_customer_addresses_pincode ON customer_addresses(postal_code);
```

### 2.2 Seller Onboarding, KYC & Isolation

```sql
-- Seller Organization
CREATE TABLE sellers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_code VARCHAR(50) UNIQUE NOT NULL, -- e.g. SEL-100234
    business_legal_name VARCHAR(255) NOT NULL,
    trade_name VARCHAR(255) NOT NULL,
    business_type VARCHAR(50) NOT NULL CHECK (business_type IN ('INDIVIDUAL', 'PROPRIETORSHIP', 'PARTNERSHIP', 'PVT_LTD', 'PUBLIC_LTD', 'LLP')),
    business_email VARCHAR(255) UNIQUE NOT NULL,
    business_phone VARCHAR(20) NOT NULL,
    logo_url VARCHAR(500),
    banner_url VARCHAR(500),
    about_text TEXT,
    
    -- Tax Compliance (India)
    gstin VARCHAR(15) UNIQUE,
    pan VARCHAR(10) NOT NULL,
    tan VARCHAR(10),
    is_composition_scheme BOOLEAN DEFAULT FALSE,
    
    -- Address
    pickup_address_line1 VARCHAR(255) NOT NULL,
    pickup_address_line2 VARCHAR(255),
    city VARCHAR(100) NOT NULL,
    state VARCHAR(100) NOT NULL,
    postal_code VARCHAR(20) NOT NULL,
    
    -- Lifecycle & Status
    status VARCHAR(30) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED', 'DEACTIVATED')),
    rejection_reason TEXT,
    approved_by UUID REFERENCES users(id),
    approved_at TIMESTAMPTZ,
    
    -- Financial Settings
    commission_override_percentage NUMERIC(5, 2), -- NULL means use category default
    settlement_cycle_days INT DEFAULT 7, -- T+7 days after return window
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_sellers_status ON sellers(status);
CREATE INDEX idx_sellers_gstin ON sellers(gstin);

-- Seller User Accounts (Organization Members with RBAC)
CREATE TABLE seller_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) NOT NULL CHECK (role IN ('SELLER_ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'FINANCE_MANAGER', 'SUPPORT_STAFF')),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(seller_id, user_id)
);

CREATE INDEX idx_seller_users_seller ON seller_users(seller_id);
CREATE INDEX idx_seller_users_user ON seller_users(user_id);

-- Seller KYC Documents
CREATE TABLE seller_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
    document_type VARCHAR(50) NOT NULL CHECK (document_type IN ('PAN_CARD', 'GST_CERTIFICATE', 'CANCELLED_CHEQUE', 'INCORPORATION_CERT', 'ADDRESS_PROOF', 'SIGNATURE')),
    document_url VARCHAR(500) NOT NULL,
    document_number VARCHAR(100),
    verification_status VARCHAR(30) DEFAULT 'PENDING' CHECK (verification_status IN ('PENDING', 'VERIFIED', 'REJECTED')),
    rejection_notes TEXT,
    verified_by UUID REFERENCES users(id),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Seller Bank Accounts (For Settlement Disbursements)
CREATE TABLE seller_bank_accounts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
    beneficiary_name VARCHAR(150) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    ifsc_code VARCHAR(15) NOT NULL,
    bank_name VARCHAR(150) NOT NULL,
    branch_name VARCHAR(150),
    is_primary BOOLEAN DEFAULT TRUE,
    is_penny_drop_verified BOOLEAN DEFAULT FALSE,
    penny_drop_reference VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### 2.3 Product Catalog, Categories & Variants

```sql
-- Hierarchical Categories (Self-referencing tree)
CREATE TABLE categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    name VARCHAR(150) NOT NULL,
    slug VARCHAR(180) UNIQUE NOT NULL,
    description TEXT,
    image_url VARCHAR(500),
    banner_url VARCHAR(500),
    level INT NOT NULL DEFAULT 1,
    display_order INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    default_commission_rate NUMERIC(5, 2) NOT NULL DEFAULT 10.00, -- Default category %
    hsn_code VARCHAR(20),
    gst_rate NUMERIC(4, 2) DEFAULT 18.00, -- e.g. 5, 12, 18, 28%
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_slug ON categories(slug);

-- Dynamic Category Attributes (e.g. Size, Color, RAM, Material)
CREATE TABLE category_attributes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
    attribute_name VARCHAR(100) NOT NULL,
    attribute_code VARCHAR(50) NOT NULL,
    data_type VARCHAR(30) DEFAULT 'SELECT' CHECK (data_type IN ('TEXT', 'NUMBER', 'SELECT', 'MULTI_SELECT', 'BOOLEAN')),
    options JSONB, -- Array of selectable values e.g. ["Red", "Blue", "Green"]
    is_required BOOLEAN DEFAULT FALSE,
    is_variant_defining BOOLEAN DEFAULT FALSE, -- Determines if used to split product variants
    is_filterable BOOLEAN DEFAULT TRUE, -- Displayed in PLP sidebar filters
    display_order INT DEFAULT 0,
    UNIQUE(category_id, attribute_code)
);

-- Brands
CREATE TABLE brands (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(150) UNIQUE NOT NULL,
    slug VARCHAR(180) UNIQUE NOT NULL,
    logo_url VARCHAR(500),
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Master Products (Owned by Seller)
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    category_id UUID NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
    brand_id UUID REFERENCES brands(id) ON DELETE SET NULL,
    title VARCHAR(255) NOT NULL,
    slug VARCHAR(280) UNIQUE NOT NULL,
    short_description TEXT,
    description TEXT NOT NULL,
    hsn_code VARCHAR(20) NOT NULL,
    gst_rate NUMERIC(4, 2) NOT NULL,
    has_variants BOOLEAN DEFAULT FALSE,
    
    -- Moderation & Publication Status
    status VARCHAR(30) DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'APPROVED', 'REJECTED', 'SUSPENDED', 'ARCHIVED')),
    moderation_notes TEXT,
    moderated_by UUID REFERENCES users(id),
    moderated_at TIMESTAMPTZ,
    
    -- SEO Metadata
    meta_title VARCHAR(255),
    meta_description TEXT,
    meta_keywords TEXT[],
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_products_seller ON products(seller_id);
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_products_brand ON products(brand_id);
CREATE INDEX idx_products_status ON products(status);

-- Product Variants
CREATE TABLE product_variants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT, -- Denormalized for rapid seller queries
    sku VARCHAR(100) UNIQUE NOT NULL,
    barcode VARCHAR(100),
    variant_name VARCHAR(255) NOT NULL, -- e.g. "Crimson Red / XL"
    mrp NUMERIC(12, 2) NOT NULL,
    selling_price NUMERIC(12, 2) NOT NULL,
    cost_price NUMERIC(12, 2), -- Internal seller cost
    weight_grams NUMERIC(10, 2) DEFAULT 0,
    dimensions_cm JSONB, -- {"length": 10, "width": 5, "height": 2}
    is_default BOOLEAN DEFAULT FALSE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_price CHECK (selling_price <= mrp)
);

CREATE INDEX idx_variants_product ON product_variants(product_id);
CREATE INDEX idx_variants_seller ON product_variants(seller_id);
CREATE INDEX idx_variants_sku ON product_variants(sku);

-- Variant Attribute Values (Mapping variant to category attributes)
CREATE TABLE product_attribute_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE CASCADE,
    attribute_id UUID NOT NULL REFERENCES category_attributes(id) ON DELETE CASCADE,
    attribute_value VARCHAR(255) NOT NULL,
    UNIQUE(variant_id, attribute_id)
);

-- Product Media
CREATE TABLE product_images (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    variant_id UUID REFERENCES product_variants(id) ON DELETE SET NULL,
    image_url VARCHAR(500) NOT NULL,
    alt_text VARCHAR(255),
    display_order INT DEFAULT 0,
    is_thumbnail BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_product_images_product ON product_images(product_id);
```

### 2.4 Inventory & Concurrency Management

```sql
-- Real-time Inventory Snapshot
CREATE TABLE inventory (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    variant_id UUID NOT NULL UNIQUE REFERENCES product_variants(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    available_quantity INT NOT NULL DEFAULT 0 CHECK (available_quantity >= 0),
    reserved_quantity INT NOT NULL DEFAULT 0 CHECK (reserved_quantity >= 0),
    low_stock_threshold INT DEFAULT 5,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_inventory_seller ON inventory(seller_id);

-- Immutable Inventory Transaction Audit Ledger
CREATE TABLE inventory_transactions (
    id BIGSERIAL PRIMARY KEY,
    inventory_id UUID NOT NULL REFERENCES inventory(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    delta_available INT NOT NULL, -- e.g. -2 or +10
    delta_reserved INT NOT NULL,  -- e.g. +2 on checkout reservation, -2 on confirm
    balance_available INT NOT NULL,
    balance_reserved INT NOT NULL,
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN ('RESTOCK', 'CHECKOUT_RESERVE', 'ORDER_CONFIRMED', 'ORDER_CANCELLED', 'RETURN_RESTOCK', 'DAMAGED_WRITE_OFF', 'MANUAL_ADJUSTMENT')),
    reference_id VARCHAR(100), -- order_id or return_id
    created_by UUID REFERENCES users(id),
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_inv_tx_inventory ON inventory_transactions(inventory_id);
CREATE INDEX idx_inv_tx_ref ON inventory_transactions(reference_id);
```

### 2.5 Carts & Shopping Engine

```sql
-- Customer Cart
CREATE TABLE carts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID UNIQUE REFERENCES customers(id) ON DELETE CASCADE,
    session_id VARCHAR(100), -- For guest visitors
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Multi-Seller Cart Items
CREATE TABLE cart_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cart_id UUID NOT NULL REFERENCES carts(id) ON DELETE CASCADE,
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT, -- Denormalized for grouping
    quantity INT NOT NULL CHECK (quantity > 0),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(cart_id, variant_id)
);

CREATE INDEX idx_cart_items_cart ON cart_items(cart_id);
CREATE INDEX idx_cart_items_seller ON cart_items(seller_id);
```

### 2.6 Master-to-Seller Order Splitting & Fulfillment

```sql
-- 1. Master Order (Single Customer Checkout View)
CREATE TABLE master_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(50) UNIQUE NOT NULL, -- e.g. ORD-2026-894732
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    
    -- Address Snapshots (Immutable against customer profile edits)
    shipping_address JSONB NOT NULL,
    billing_address JSONB NOT NULL,
    
    -- Financial Totals
    subtotal_amount NUMERIC(12, 2) NOT NULL,
    discount_amount NUMERIC(12, 2) DEFAULT 0.00,
    shipping_fee_total NUMERIC(12, 2) DEFAULT 0.00,
    tax_amount NUMERIC(12, 2) NOT NULL,
    total_payable NUMERIC(12, 2) NOT NULL,
    
    payment_status VARCHAR(30) DEFAULT 'PENDING' CHECK (payment_status IN ('PENDING', 'AUTHORIZED', 'PAID', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED')),
    master_status VARCHAR(30) DEFAULT 'PROCESSING' CHECK (master_status IN ('PAYMENT_PENDING', 'PROCESSING', 'PARTIALLY_SHIPPED', 'SHIPPED', 'DELIVERED', 'CANCELLED')),
    
    applied_coupon_id UUID,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_master_orders_customer ON master_orders(customer_id);
CREATE INDEX idx_master_orders_number ON master_orders(order_number);
CREATE INDEX idx_master_orders_created ON master_orders(created_at);

-- 2. Seller Orders (Discrete Seller Fulfillment Packages)
CREATE TABLE seller_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_order_number VARCHAR(60) UNIQUE NOT NULL, -- e.g. ORD-2026-894732-S01
    master_order_id UUID NOT NULL REFERENCES master_orders(id) ON DELETE RESTRICT,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    
    -- Financial Subtotal for this Seller
    subtotal_amount NUMERIC(12, 2) NOT NULL,
    discount_share NUMERIC(12, 2) DEFAULT 0.00,
    shipping_fee NUMERIC(12, 2) DEFAULT 0.00,
    tax_amount NUMERIC(12, 2) NOT NULL,
    seller_order_total NUMERIC(12, 2) NOT NULL,
    
    -- Platform Commission & Settlement Forecast
    total_commission_amount NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    total_commission_gst NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    net_seller_payable NUMERIC(12, 2) NOT NULL DEFAULT 0.00,
    settlement_status VARCHAR(30) DEFAULT 'PENDING_DELIVERY' CHECK (settlement_status IN ('PENDING_DELIVERY', 'IN_ESCROW', 'ELIGIBLE_FOR_SETTLEMENT', 'SETTLED', 'ON_HOLD', 'CANCELLED')),
    
    -- Fulfillment Lifecycle
    status VARCHAR(30) DEFAULT 'ORDER_CONFIRMED' CHECK (status IN ('ORDER_CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED')),
    cancelled_by VARCHAR(30), -- 'CUSTOMER', 'SELLER', 'ADMIN'
    cancellation_reason TEXT,
    
    packed_at TIMESTAMPTZ,
    shipped_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    return_window_closes_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_seller_orders_seller ON seller_orders(seller_id);
CREATE INDEX idx_seller_orders_master ON seller_orders(master_order_id);
CREATE INDEX idx_seller_orders_status ON seller_orders(status);
CREATE INDEX idx_seller_orders_settlement ON seller_orders(settlement_status);

-- 3. Order Items
CREATE TABLE order_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_order_id UUID NOT NULL REFERENCES seller_orders(id) ON DELETE CASCADE,
    master_order_id UUID NOT NULL REFERENCES master_orders(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    variant_id UUID NOT NULL REFERENCES product_variants(id) ON DELETE RESTRICT,
    
    -- Snapshot data at time of purchase
    product_title VARCHAR(255) NOT NULL,
    variant_name VARCHAR(255) NOT NULL,
    sku VARCHAR(100) NOT NULL,
    hsn_code VARCHAR(20) NOT NULL,
    unit_price NUMERIC(12, 2) NOT NULL,
    quantity INT NOT NULL CHECK (quantity > 0),
    total_price NUMERIC(12, 2) NOT NULL,
    tax_rate NUMERIC(4, 2) NOT NULL,
    tax_amount NUMERIC(12, 2) NOT NULL,
    
    -- Commission on this Line Item
    commission_percentage NUMERIC(5, 2) NOT NULL,
    commission_amount NUMERIC(12, 2) NOT NULL,
    commission_gst NUMERIC(12, 2) NOT NULL,
    net_line_payable NUMERIC(12, 2) NOT NULL,
    
    status VARCHAR(30) DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_order_items_seller_order ON order_items(seller_order_id);
CREATE INDEX idx_order_items_variant ON order_items(variant_id);
CREATE INDEX idx_order_items_seller ON order_items(seller_id);

-- Order Status History (Audit Trail)
CREATE TABLE order_status_history (
    id BIGSERIAL PRIMARY KEY,
    seller_order_id UUID REFERENCES seller_orders(id) ON DELETE CASCADE,
    master_order_id UUID REFERENCES master_orders(id) ON DELETE CASCADE,
    from_status VARCHAR(50),
    to_status VARCHAR(50) NOT NULL,
    notes TEXT,
    changed_by UUID REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);
```

### 2.7 Payments, Refunds, Commissions & Settlements

```sql
-- Payments
CREATE TABLE payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    master_order_id UUID NOT NULL REFERENCES master_orders(id) ON DELETE RESTRICT,
    gateway_provider VARCHAR(50) NOT NULL CHECK (gateway_provider IN ('RAZORPAY', 'STRIPE', 'CASHFREE', 'PAYTM', 'COD')),
    gateway_payment_id VARCHAR(100),
    gateway_order_id VARCHAR(100),
    payment_method VARCHAR(50), -- UPI, CARD, NETBANKING, WALLET, COD
    amount NUMERIC(12, 2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'INR',
    status VARCHAR(30) NOT NULL CHECK (status IN ('INITIATED', 'PENDING', 'CAPTURED', 'FAILED', 'REFUNDED')),
    error_message TEXT,
    gateway_payload JSONB,
    captured_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_payments_master ON payments(master_order_id);
CREATE INDEX idx_payments_gateway_id ON payments(gateway_payment_id);

-- Refunds
CREATE TABLE refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES payments(id) ON DELETE RESTRICT,
    master_order_id UUID NOT NULL REFERENCES master_orders(id) ON DELETE RESTRICT,
    seller_order_id UUID REFERENCES seller_orders(id) ON DELETE RESTRICT,
    amount NUMERIC(12, 2) NOT NULL,
    refund_gateway_id VARCHAR(100),
    refund_type VARCHAR(30) DEFAULT 'ORIGINAL_SOURCE' CHECK (refund_type IN ('ORIGINAL_SOURCE', 'WALLET', 'MANUAL_NEFT')),
    status VARCHAR(30) DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSED', 'FAILED')),
    reason TEXT,
    processed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Commission Rules Engine
CREATE TABLE commission_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rule_name VARCHAR(150) NOT NULL,
    category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
    seller_id UUID REFERENCES sellers(id) ON DELETE CASCADE,
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    percentage NUMERIC(5, 2) NOT NULL,
    fixed_fee NUMERIC(10, 2) DEFAULT 0.00,
    priority INT DEFAULT 1, -- 1=Default, 2=Category, 3=Seller, 4=Product
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Seller Settlement Batches
CREATE TABLE seller_settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    settlement_reference VARCHAR(60) UNIQUE NOT NULL, -- e.g. SETTLE-SEL100234-20261005
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    bank_account_id UUID NOT NULL REFERENCES seller_bank_accounts(id) ON DELETE RESTRICT,
    
    total_sales_amount NUMERIC(12, 2) NOT NULL,
    total_commission_deducted NUMERIC(12, 2) NOT NULL,
    total_gst_deducted NUMERIC(12, 2) NOT NULL,
    total_tcs_tds_deducted NUMERIC(12, 2) DEFAULT 0.00,
    shipping_adjustments NUMERIC(12, 2) DEFAULT 0.00,
    net_disbursed_amount NUMERIC(12, 2) NOT NULL,
    
    status VARCHAR(30) DEFAULT 'PROCESSING' CHECK (status IN ('DRAFT', 'PROCESSING', 'PAID', 'FAILED', 'ON_HOLD')),
    payout_gateway_reference VARCHAR(100),
    failure_reason TEXT,
    period_start_date DATE NOT NULL,
    period_end_date DATE NOT NULL,
    disbursed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_settlements_seller ON seller_settlements(seller_id);
CREATE INDEX idx_settlements_status ON seller_settlements(status);

-- Settlement Line Items
CREATE TABLE settlement_items (
    id BIGSERIAL PRIMARY KEY,
    settlement_id UUID NOT NULL REFERENCES seller_settlements(id) ON DELETE CASCADE,
    seller_order_id UUID NOT NULL REFERENCES seller_orders(id) ON DELETE RESTRICT,
    order_item_id UUID NOT NULL REFERENCES order_items(id) ON DELETE RESTRICT,
    gross_amount NUMERIC(12, 2) NOT NULL,
    commission_amount NUMERIC(12, 2) NOT NULL,
    gst_amount NUMERIC(12, 2) NOT NULL,
    net_payable NUMERIC(12, 2) NOT NULL
);
```

### 2.8 Logistics, Shipments, Returns & Reviews

```sql
-- Shipments
CREATE TABLE shipments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    seller_order_id UUID NOT NULL REFERENCES seller_orders(id) ON DELETE RESTRICT,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    courier_partner VARCHAR(50) NOT NULL, -- Delhivery, Shiprocket, Bluedart
    awb_number VARCHAR(100) UNIQUE NOT NULL,
    shipping_label_url VARCHAR(500),
    manifest_url VARCHAR(500),
    pickup_token VARCHAR(100),
    status VARCHAR(50) DEFAULT 'LABEL_GENERATED' CHECK (status IN ('LABEL_GENERATED', 'PICKUP_SCHEDULED', 'PICKED_UP', 'IN_TRANSIT', 'OUT_FOR_DELIVERY', 'DELIVERED', 'RTO_INITIATED', 'RTO_DELIVERED')),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_shipments_seller_order ON shipments(seller_order_id);
CREATE INDEX idx_shipments_awb ON shipments(awb_number);

-- Shipment Tracking Events (Fed via Couriers Webhooks)
CREATE TABLE shipment_tracking_events (
    id BIGSERIAL PRIMARY KEY,
    shipment_id UUID NOT NULL REFERENCES shipments(id) ON DELETE CASCADE,
    event_status VARCHAR(100) NOT NULL,
    event_location VARCHAR(150),
    event_timestamp TIMESTAMPTZ NOT NULL,
    details TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

-- Returns
CREATE TABLE returns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    return_number VARCHAR(60) UNIQUE NOT NULL,
    seller_order_id UUID NOT NULL REFERENCES seller_orders(id) ON DELETE RESTRICT,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    reason VARCHAR(100) NOT NULL,
    description TEXT,
    proof_images TEXT[],
    status VARCHAR(30) DEFAULT 'REQUESTED' CHECK (status IN ('REQUESTED', 'APPROVED', 'REJECTED', 'PICKUP_SCHEDULED', 'PICKED_UP', 'RECEIVED_BY_SELLER', 'INSPECTED_ACCEPTED', 'INSPECTED_REJECTED', 'REFUNDED')),
    rejection_reason TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_returns_seller_order ON returns(seller_order_id);
CREATE INDEX idx_returns_seller ON returns(seller_id);

-- Product Reviews
CREATE TABLE reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    seller_id UUID NOT NULL REFERENCES sellers(id) ON DELETE RESTRICT,
    rating INT NOT NULL CHECK (rating >= 1 AND rating <= 5),
    headline VARCHAR(200),
    comment TEXT,
    images TEXT[],
    is_verified_purchase BOOLEAN DEFAULT TRUE,
    is_approved BOOLEAN DEFAULT TRUE, -- Moderation flag
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reviews_product ON reviews(product_id);
CREATE INDEX idx_reviews_rating ON reviews(rating);

-- Audit Logs
CREATE TABLE audit_logs (
    id BIGSERIAL PRIMARY KEY,
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    actor_type VARCHAR(30) NOT NULL, -- 'SUPER_ADMIN', 'SELLER_USER', 'SYSTEM'
    ip_address VARCHAR(45),
    user_agent TEXT,
    action VARCHAR(100) NOT NULL, -- e.g. 'SELLER_SUSPENDED', 'COMMISSION_RULE_UPDATED'
    target_entity VARCHAR(100) NOT NULL, -- 'seller', 'product', 'settlement'
    target_id VARCHAR(100) NOT NULL,
    old_values JSONB,
    new_values JSONB,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_entity ON audit_logs(target_entity, target_id);
CREATE INDEX idx_audit_created ON audit_logs(created_at);
```
