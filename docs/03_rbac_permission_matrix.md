# Role-Based Access Control (RBAC) & Permission Matrix
## Multi-Vendor E-Commerce Marketplace Platform

---

## 1. Architectural RBAC Philosophy

Security and multi-tenant isolation in a multi-vendor marketplace cannot rely on UI hiding. It is strictly enforced through **three defense lines**:
1. **JWT Claim Verification:** Identity token carries `user_type`, `roles`, and where applicable, `seller_id`.
2. **Endpoint Middleware Guards:** API routes declare explicit permission requirements (e.g., `@RequirePermission('seller_order:update_status')`).
3. **Data Access Layer Tenant Scoping:** Every SQL query executed within a seller context automatically appends `WHERE seller_id = $seller_id` or executes within a PostgreSQL Row Level Security (RLS) session variable.

```mermaid
flowchart TD
    Req[Incoming HTTP Request] --> JWT[Verify JWT Signature & Expiry]
    JWT --> Extract[Extract Claims: user_id, user_type, seller_id, permissions]
    Extract --> PermCheck{Has Required Permission?}
    PermCheck -- No --> Deny403[403 Forbidden]
    PermCheck -- Yes --> ScopeCheck{Is Seller Scope?}
    ScopeCheck -- Yes --> ScopeEnforce[Append 'WHERE seller_id = session.seller_id']
    ScopeCheck -- No --> ExecQuery[Execute Platform Query]
    ScopeEnforce --> DB[(PostgreSQL)]
    ExecQuery --> DB
```

---

## 2. Platform Roles Breakdown

### 2.1 Marketplace Platform Administration (Global Level)
- **`SUPER_ADMIN`**: Full platform authority. Controls platform configuration, commission engine, financial payout approvals, role assignment, and system audit logs.
- **`SELLER_MANAGER`**: Inspects seller registrations, reviews KYC documents, approves/rejects sellers, and manages seller compliance suspensions.
- **`PRODUCT_ADMIN`**: Moderates new catalog listings, approves/rejects submitted seller products, manages global categories and attributes.
- **`ORDER_ADMIN`**: Global oversight of all master and seller orders, handles customer escalations, initiates platform-level cancellations.
- **`FINANCE_ADMIN`**: Oversees gross marketplace value (GMV), configures commission rules, audits settlements, and authorizes payout batches.
- **`LOGISTICS_ADMIN`**: Manages carrier partner credentials, monitors delivery SLA breaches, handles transit disputes.
- **`CUSTOMER_SUPPORT`**: Accesses customer orders, tracking history, reviews, and issues store credit / replacement approvals.

### 2.2 Seller Organization Roles (Tenant Scoped: `seller_id`)
- **`SELLER_ADMIN`**: Owner/Administrator of the seller account. Manages staff member invitations, bank accounts, and overall store settings.
- **`SELLER_PRODUCT_MGR`**: Creates, updates, and archives products and variants. Uploads media and requests product moderation.
- **`SELLER_INVENTORY_MGR`**: Adjusts stock levels, monitors low-stock alerts, manages inventory transaction logs.
- **`SELLER_ORDER_MGR`**: Processes incoming orders, prints packing slips, requests shipping labels/AWBs, marks items packed and shipped.
- **`SELLER_FINANCE_MGR`**: Views sales statements, commission breakdown per line item, and tracks payout settlement status.
- **`SELLER_SUPPORT`**: Responds to customer inquiries, inspects physical return items, and recommends return acceptance/rejection.

### 2.3 Storefront User
- **`CUSTOMER`**: Authenticated shopper managing their personal wishlist, cart, orders, addresses, reviews, and returns.

---

## 3. Comprehensive Permission Matrix

| Module | Permission Code | Super Admin | Seller Mgr | Product Admin | Order Admin | Finance Admin | Seller Admin | Seller Product | Seller Order | Seller Finance | Customer |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Auth & Staff** | `user:staff:manage` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `seller_user:manage` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ❌ | ❌ | ❌ |
| **Seller Onboarding** | `seller:profile:view` | ✅ | ✅ | ❌ | ❌ | ✅ | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) | ❌ |
| | `seller:kyc:review` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `seller:kyc:submit` | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ❌ | ❌ | ❌ |
| | `seller:status:update` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `seller:bank:edit` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ❌ | ❌ | ❌ |
| **Catalog** | `category:manage` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `brand:manage` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `product:create` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ✅ (own) | ❌ | ❌ | ❌ |
| | `product:edit` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ✅ (own) | ❌ | ❌ | ❌ |
| | `product:delete` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ✅ (own) | ❌ | ❌ | ❌ |
| | `product:moderate` | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `product:view_all` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ (own) | ✅ (own) | ✅ (own) | ✅ (own) | Public |
| **Inventory** | `inventory:view` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ✅ (own) | ✅ (own) | ❌ | ❌ |
| | `inventory:adjust` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ❌ | ❌ | ❌ |
| | `inventory:history` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ❌ | ❌ | ❌ |
| **Orders** | `order:master:view` | ✅ | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) |
| | `order:seller:view` | ✅ | ❌ | ❌ | ✅ | ✅ | ✅ (own) | ❌ | ✅ (own) | ✅ (own) | ❌ |
| | `order:seller:pack` | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ✅ (own) | ❌ | ❌ |
| | `order:seller:ship` | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ✅ (own) | ❌ | ❌ |
| | `order:cancel` | ✅ | ❌ | ❌ | ✅ | ❌ | ✅ (own) | ❌ | ✅ (own) | ❌ | ✅ (own)* |
| **Logistics** | `shipping:label:generate`| ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own) | ❌ | ✅ (own) | ❌ | ❌ |
| | `shipping:track` | ✅ | ❌ | ❌ | ✅ | ❌ | ✅ (own) | ❌ | ✅ (own) | ❌ | ✅ (own) |
| **Finance** | `commission:rules:edit`| ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `settlement:view` | ✅ | ❌ | ❌ | ❌ | ✅ | ✅ (own) | ❌ | ❌ | ✅ (own) | ❌ |
| | `settlement:create_batch`| ✅| ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `settlement:disburse` | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Returns** | `return:request` | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ✅ (own) |
| | `return:inspect` | ✅ | ❌ | ❌ | ✅ | ❌ | ✅ (own) | ❌ | ✅ (own) | ❌ | ❌ |
| | `refund:issue` | ✅ | ❌ | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Marketing** | `coupon:manage` | ✅ | ❌ | ❌ | ❌ | ❌ | ✅ (own)* | ❌ | ❌ | ❌ | ❌ |
| | `banner:manage` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| **Governance**| `audit_log:view` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |
| | `system_config:edit` | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ | ❌ |

*\*Notes:*  
- *(own)*: The user can strictly view or modify records belonging solely to their own `seller_id` or `customer_id`.
- `order:cancel (Customer)*`: Permitted only prior to the seller order advancing to `SHIPPED` status.
- `coupon:manage (Seller)*`: Permitted only for store-specific promotions subsidized by the seller's margin.

---

## 4. Multi-Tenant Enforcement Code Patterns

### 4.1 Route Guard Middleware (Node.js / Express)
```javascript
// Example: Authorize specific permission
const requirePermission = (permissionCode) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'Unauthenticated' });
    }
    
    // Super Admin bypasses all checks
    if (req.user.user_type === 'SUPER_ADMIN') {
      return next();
    }
    
    if (!req.user.permissions || !req.user.permissions.includes(permissionCode)) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: Insufficient permissions',
        required: permissionCode
      });
    }
    next();
  };
};
```

### 4.2 Data Scoping Enforcement Pattern
```javascript
// Example: Service layer ensures seller_id matches session
const getSellerOrders = async (sellerIdFromSession, queryFilters) => {
  // sellerIdFromSession is extracted securely from authenticated req.user.seller_id
  const sql = `
    SELECT so.*, mo.order_number, mo.shipping_address
    FROM seller_orders so
    JOIN master_orders mo ON so.master_order_id = mo.id
    WHERE so.seller_id = $1
    ORDER BY so.created_at DESC
    LIMIT $2 OFFSET $3
  `;
  return await db.query(sql, [sellerIdFromSession, queryFilters.limit, queryFilters.offset]);
};
```
