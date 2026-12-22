# FULL MASTER PROMPT — Production-Ready Multi-Vendor E-Commerce Marketplace
**Stack: React + Node.js/Express + MongoDB/Mongoose | REST API | Fully API-driven dynamic UI**

> HOW TO USE: Give this entire file to an AI coding agent. If you also have a BRD, the BRD is the source of truth for business rules; this prompt ensures nothing fundamental is missed. Do not declare completion until Section 40 (Final Acceptance) is satisfied and a gap list is provided.

---

## 0. ROLE & WORKING RULES FOR THE AGENT

You are a senior full-stack architect and engineer. Build a real multi-vendor marketplace (not a single-store shop) with three independent portals. Work in this order and verify each step before moving on:

1. Models, state machines, pricing/ledger services + unit tests
2. Auth + RBAC
3. Catalog + image pipeline
4. Cart, checkout, payment, orders
5. Fulfillment, shipping
6. Returns, refunds, settlements, subscriptions/commission statements
7. Theme system + CMS + dynamic UI
8. Portal UIs
9. Seed data, E2E tests, traceability matrix, docs

Rules: never skip a requirement silently; mark anything unfinished in the traceability matrix. Never commit secrets. Business logic lives in services, never duplicated in controllers.

---

## 1. TECH STACK

- Frontend: React.js (Vite), Redux Toolkit + RTK Query (or TanStack Query), React Router, Tailwind (mapped to CSS variables), responsive desktop/tablet/mobile
- Backend: Node.js + Express.js, REST API, versioned `/api/v1`
- DB: MongoDB + Mongoose (**replica set required for transactions**; provide docker-compose single-node replica set)
- Cache/queues: Redis + BullMQ (or Agenda)
- Auth: JWT access token + rotating refresh tokens; bcrypt/argon2
- Validation: Zod (single source for validation + OpenAPI docs)
- Storage: configurable object-storage adapter (S3 / R2 / GCS / local)
- Image processing: `sharp`
- Payments: provider abstraction (Razorpay, Stripe, others)
- Email/SMS/push: provider abstraction
- Search: adapter (Mongo text/Atlas Search, Meilisearch, or Elasticsearch)
- Docs: Swagger/OpenAPI 3
- Tests: Jest/Vitest + Supertest + Playwright/Cypress

---

## 2. CORE ARCHITECTURE & PORTALS

Three logically independent portals:
- Admin: `/admin/*`
- Seller: `/seller/*`
- Customer: `/*`

Roles (minimum): `SUPER_ADMIN`, `ADMIN` (with granular sub-roles: Finance Admin, Catalog Admin, Support Admin), `SELLER`, `CUSTOMER`.

Strict RBAC at BOTH frontend route level and backend API level. Never rely on UI hiding. Examples that must fail: Seller → `/admin/dashboard`; Customer → `/seller/orders`; Admin acting as Seller without an explicit supported role.

Clean architecture folders: `routes / controllers / services / repositories / models / middleware / validators / utils / config / jobs / integrations`. Centralize: financial calculations, order state transitions, permission checks.

---

## 3. AUTHENTICATION

**Customer:** register, login, logout, email/phone verification, OTP (configurable), forgot/reset/change password, refresh token, session management (list/revoke devices), deactivate account, delete account where permitted.

**Seller lifecycle:** Admin creates seller → invitation generated → seller gets activation link → verifies → **sets own password** → logs in. Admin never sees or sets a plaintext password. Secure single-use activation token (hashed in DB), expiry, resend invite, reset password, approval, suspension, activation/deactivation.

**Admin:** secure login, logout, change/reset password, optional 2FA (TOTP) architecture, session/token management.

Security: refresh-token rotation with reuse detection, httpOnly secure cookies where applicable, short JWT expiry, no plaintext passwords ever, login throttling/lockout.

---

## 4. ACCESS CONTROL MATRIX (implement as central permission config)

| Feature | Admin | Seller | Customer |
|---|---|---|---|
| Manage sellers | YES | NO | NO |
| Manage all products | YES | NO | NO |
| Create own product | Optional | YES | NO |
| View own orders | YES | YES | YES |
| View other seller orders | YES | NO | NO |
| Create admin coupon | YES | NO | NO |
| Create seller coupon | Optional | YES (if enabled) | NO |
| Manage inventory | YES | Own only | NO |
| Process own orders | YES | YES | NO |
| Process refunds | By permission | By permission | Request only |
| View all finance | YES | NO | NO |
| View own settlement | YES | YES | NO |
| Manage users | YES | NO | Own profile |
| Manage platform settings & theme | YES | NO | NO |

Every seller-owned query MUST enforce `sellerId = authenticatedUser.sellerId` at backend (repository-level scoping, not controller-level afterthought). Every customer-owned query enforces `customerId = authenticatedUser.id`. Never trust `price, discount, sellerId, userId, commission, tax, stock, refundAmount` from the client.

---

## 5. ADMIN PORTAL

**Dashboard:** total sales, orders, customers, sellers, products, pending seller approvals, pending product approvals, pending orders, returns, refunds, revenue, commission, seller payable, pending/completed settlements, subscription MRR/ARR, recent orders/sellers/customers, low-stock products. Charts: sales, orders, revenue, commission, seller performance, product performance. Hide financial widgets from admin roles without finance permission.

**Seller management:** add, invite, view, edit, approve, reject, suspend, activate, deactivate, delete/deactivate per rules; view documents/KYC, products, orders, settlements, ledger.

Seller fields: business name, owner name, email, phone, address, business info, tax info (GST/PAN), bank/settlement info (encrypted at rest), KYC documents, status, plan.

Seller statuses: `INVITED, PENDING, ACTIVE, REJECTED, SUSPENDED, INACTIVE`.

**Suspension matrix (document + implement):**
- Existing products: hidden from storefront
- New orders: blocked
- In-flight orders: configurable (must-fulfil or auto-cancel + refund)
- Settlements: held
- Login: allowed read-only
- Returns/refunds: still processed
- Subscription: paused/handled per plan rules

---

## 6. SELLER PORTAL

Fully independent dashboard showing only own: products, inventory, orders, fulfillment info needed for orders (minimal customer data), returns, settlements, coupons (if enabled), reports, subscription/plan, commission statements. Seller can never fetch another seller's record by changing an ID.

---

## 7. PRODUCT MANAGEMENT

Fields: name, slug (unique), description, short description, brand, category, subcategory, SKU (unique), images, videos, attributes, variants (color, size, weight, dimensions), MRP, selling price, discount, tax, HSN, shipping info, return policy, stock, low-stock threshold, status.

Statuses: `DRAFT, PENDING_APPROVAL, APPROVED, REJECTED, ACTIVE, INACTIVE, OUT_OF_STOCK`.

Admin: approve, reject, request changes, publish, unpublish, deactivate. All audit-logged. Price/critical edits on live products may trigger re-approval (configurable).

---

## 8. INVENTORY

Seller: add/remove/update stock, bulk update (CSV), view stock, low-stock, out-of-stock, history. Maintain an **inventory ledger** (`InventoryTransaction`: type, qty, before, after, reference, actor, at).

Example: opening 10 → order −1 = 9 → cancellation +1 = 10 → return +1 only if item is restock-eligible.

Prevent overselling: atomic `findOneAndUpdate({stock: {$gte: qty}}, {$inc: {stock: -qty}})` inside transactions; reservations with TTL; reservation expiry job.

---

## 9. CUSTOMER SHOPPING

**Homepage (all sections from API):** header, search, categories, banners, featured, trending, recommended, offers, brand strip, seller spotlight.

**Listing:** search, filters (category, brand, price, rating, availability, seller, size, color), sorting, pagination/infinite scroll (cursor). Filter options come from a **facets API**.

**Product detail:** image gallery with zoom (Section 22), info, price, MRP, discount, variants, stock, seller, delivery info (pincode check), return policy, reviews, ratings, related products.

---

## 10. CART

Multi-seller cart; every cart item keeps seller ownership; grouped by seller in UI. Server validates before checkout: availability, current price, stock, product status, seller status, variant availability. Price-change and removed-product cases must show clear messages (never silently charge a new price).

---

## 11. MULTI-SELLER CHECKOUT (CRITICAL)

One checkout → ONE parent order (`ORDER-10001`) → seller sub-orders (`ORDER-10001-S1`, `-S2`, `-S3`).
Customer sees parent order; each seller sees only own sub-order; admin sees all.

**Flow:**
1. `POST /api/v1/checkout/validate` → server re-validates cart, applies coupon, returns **price quote** with `quoteId` + expiry.
2. `POST /api/v1/orders` (requires `Idempotency-Key`) → ONE transaction: reserve inventory (TTL), create Order, OrderItems, SellerOrders, Payment(CREATED), pending ledger entries. Order = `PENDING_PAYMENT`.
3. `POST /api/v1/payments/create` → gateway order via provider adapter.
4. Payment confirmed ONLY by signature-verified webhook and/or server-side verification (never the browser callback alone).
5. On PAID: convert reservation to deduction, order → `PAID` → `CONFIRMED`, write ledger, notify.
6. Expiry job releases reservations and marks unpaid orders `FAILED`.
7. "Paid but order failed" → reconciliation job → auto-refund or manual-review queue.

---

## 12. MONEY CALCULATION (CENTRALIZED PRICING SERVICE)

Single service for all calculations. Integer minor units (paise) or Decimal128 consistently — **no floating-point math**.

Calculate: item subtotal, seller subtotal, product discount, coupon discount, tax (GST rules incl. CGST/SGST/IGST by state), shipping, platform commission, seller-funded discount, admin-funded discount, payment fees, other fees, customer payable, seller payable, platform revenue.

**Allocation rules:**
- Coupon discount allocated pro-rata by item subtotal (after product discount); rounding remainder to the last item so sums are exact.
- Each allocation stores `fundedBy: ADMIN | SELLER`.
- Shipping allocated per seller sub-order (per-seller, flat, or free-above-threshold; configurable).
- Allocations are stored on OrderItem and never recomputed.

**Mandatory unit test (₹1,850 example):** A ₹500 (S1) + B ₹800 (S2) + C ₹700 (S3) − coupon ₹300 + shipping ₹150 = ₹1,850. Refund of B is derived from stored allocation; S1 and S3 unaffected unless a shared-discount rule says otherwise; platform revenue adjusted correctly.

---

## 13. COUPONS

Admin creates coupons. Fields: code (unique), type (percentage/fixed), value, min cart value, max discount, start/end, total usage limit, per-customer limit, first-order-only, seller restriction, product restriction, category restriction, active flag. Optional seller coupons (admin-enabled).

Clearly distinguish `ADMIN_FUNDED` vs `SELLER_FUNDED` — it affects settlement. Validate server-side before checkout AND during order creation (atomic usage counter to survive races). Coupon expiring mid-checkout, disabled after order, and max-limit races must be handled.

---

## 14. PAYMENT (PROVIDER ABSTRACTION)

Interface: `createOrder, verifyPayment, verifyWebhookSignature, capture, refund, fetchPayment`. Adapters for Razorpay and Stripe (others pluggable).

Statuses: `CREATED, PENDING, AUTHORIZED, PAID, FAILED, CANCELLED, REFUND_PENDING, PARTIALLY_REFUNDED, REFUNDED`.

Handle: success, failure, timeout, retry, duplicate callback, duplicate webhook, paid-but-order-failed, order-created-but-payment-pending. Webhooks idempotent via `WebhookEvent` store with unique `providerEventId`. Store raw payloads (PII-safe).

---

## 15. STATE MACHINES (CENTRALIZED, WITH UNIT TESTS)

Separate machines, each in its own module with an allowed-transition table:

- **Payment** (Section 14)
- **SellerOrder:** `NEW → ACCEPTED → PROCESSING → PACKED → READY_FOR_PICKUP → SHIPPED → OUT_FOR_DELIVERY → DELIVERED`, plus `CANCELLED`, `FAILED`
- **OrderItem:** item-level cancel/return/refund/replacement
- **Parent Order status = DERIVED** from sub-orders (e.g., `PARTIALLY_SHIPPED, PARTIALLY_DELIVERED, PARTIALLY_CANCELLED, COMPLETED`); never manually set. Overall lifecycle values to support: `PENDING_PAYMENT, PAID, CONFIRMED, PROCESSING, PACKED, SHIPPED, OUT_FOR_DELIVERY, DELIVERED, CANCELLED, FAILED, RETURN_REQUESTED, RETURN_APPROVED, RETURN_REJECTED, RETURNED, REFUND_PENDING, REFUNDED, REPLACEMENT_REQUESTED, REPLACEMENT_SHIPPED, REPLACEMENT_DELIVERED`
- **Return:** `REQUESTED, APPROVED, REJECTED, PICKUP_SCHEDULED, PICKED_UP, RECEIVED, INSPECTED, REFUND_PENDING, COMPLETED`
- **Refund:** `INITIATED, PENDING, PROCESSED, FAILED, COMPLETED`

Arbitrary status changes are rejected. Every transition writes history: `{from, to, actorId, actorRole, reason, note, at}`.

Seller cannot modify: another seller's order, customer payment amount, admin commission, other sellers' settlement.

---

## 16. SHIPPING & TRACKING

Shipping provider abstraction (Shiprocket/Delhivery/etc. pluggable). Store carrier, AWB, shipment ID, pickup date, expected delivery, current status, tracking events (`ShipmentTrackingEvent`). Webhook/polling job for tracking updates.

Customer timeline: Order placed → Confirmed → Packed → Shipped → In transit → Out for delivery → Delivered. For multi-seller orders show **seller-wise** tracking (e.g., Seller A Delivered, Seller B In Transit, Seller C Cancelled).

---

## 17. CANCELLATION

Customer, seller (where permitted), and admin cancellation validated against current state. On cancel: update order, restore inventory when appropriate, calculate refund, update seller + platform ledger, update payment/refund, notify. Handle cancel-after-shipment (converted to return/RTO flow), single-seller cancel inside multi-seller order.

---

## 18. RETURNS

Customer requests return per product/order policy and return window. Fields: orderId, orderItemId, reason, description, images, requestedAt, status. Seller/admin process by permission. Handle: duplicate return request, after-window request, damaged returned product (partial refund / reject / no restock), replacement unavailable (fallback to refund), return pickup scheduling.

---

## 19. REFUNDS

Full, partial (selected items), and multi-seller refunds. Refund is computed from the **original stored allocation** (product amount, coupon allocation, tax, shipping, commission, seller-funded discount, admin-funded discount, return fee) — never just the MRP. Idempotent; duplicate refund request rejected; gateway refund failure goes to retry/manual queue; ledger reversal entries created.

---

## 20. REFUND AFTER SELLER SETTLEMENT (MANDATORY)

If the seller was already paid, create a financial adjustment. Mechanism configurable: future settlement deduction | seller wallet debit | balance adjustment | manual finance adjustment. Never create silent/unexplained negative balances; every adjustment has a ledger entry with reason and reference.

---

## 21. COMMISSION, SELLER SUBSCRIPTION PLANS & MONTHLY/YEARLY BILLING

### 21.1 Per-order commission (default model)
Types: percentage, fixed, category-specific, seller-specific, product-specific. Precedence: `Product > Seller > Plan > Category > Global default`.
Commission base configurable: `SELLING_PRICE_AFTER_PRODUCT_DISCOUNT` (default) | `AFTER_ALL_DISCOUNTS` | `MRP`; configurable whether tax/shipping are inside base; commission on refunds reversed proportionally (configurable).
Store `commissionSnapshot {ruleId, type, rate, fixed, base, amount, planId, planVersion}` on every OrderItem. Never recalculate history.

### 21.2 Seller subscription plans (Monthly / Yearly)
Entities: `SellerPlan`, `SellerSubscription`, `SubscriptionInvoice`, `PlanChangeLog`.
- Plan: name (FREE/BASIC/PRO/ENTERPRISE, admin-editable), `monthlyPrice`, `yearlyPrice`, `yearlyDiscountPercent`, `commissionRate`, `productLimit`, `featureFlags`, `trialDays`, `isActive`, `version`.
- `billingCycle: MONTHLY | YEARLY`; status: `TRIAL, ACTIVE, PAST_DUE, GRACE, SUSPENDED, CANCELLED, EXPIRED`.
- Fee payment via gateway OR auto-deduction from settlement (configurable).
- Renewal job: invoice N days before renewal → charge → retry schedule (day 1/3/7) → grace period → restrict (no new listings; existing orders still fulfilled).
- Upgrade immediate with proration; downgrade at cycle end.
- Plan snapshot stored on each OrderItem; plan changes never alter past orders.
- GST invoice per subscription invoice; ledger types `SUBSCRIPTION_FEE`, `SUBSCRIPTION_REFUND`.

### 21.3 Monthly / yearly commission statements & reports
- Auto-generated **monthly statement** per seller: gross sales, discounts, tax, commission, fees, refunds, adjustments, net (PDF + CSV + in-app).
- **Yearly / financial-year (Apr–Mar) statement** for tax filing.
- Admin views: commission by day/month/year, by seller, category, plan; MRR/ARR, churn, upcoming renewals.
- Finalized statements are immutable; corrections via adjustment entries only.

---

## 22. SELLER SETTLEMENT

Seller balance distinguishes: gross sales, discounts, taxes, commission, fees, refunds, adjustments, net payable, pending settlement, paid settlement.

Eligibility: money becomes "available" only after `deliveredAt + returnWindowDays` (per category). Cycle configurable: `DAILY | WEEKLY | BIWEEKLY | MONTHLY`. Support hold, rolling reserve %, minimum payout, negative-balance carry-forward.

Statuses: `PENDING, PROCESSING, PAID, FAILED, ON_HOLD, ADJUSTED`.
Admin: view ledger, create/process, hold, release, history, export report. Seller: own history only. Settlement failure → retry/ON_HOLD with reason. Settlement runs are idempotent.

---

## 23. FINANCIAL LEDGER (IMMUTABLE)

Append-only. Entry types: `CUSTOMER_PAYMENT, ORDER_CHARGE, COUPON_DISCOUNT, COMMISSION, SHIPPING_CHARGE, TAX, SELLER_PAYABLE, SETTLEMENT, REFUND, RETURN_ADJUSTMENT, CANCELLATION, MANUAL_ADJUSTMENT, SUBSCRIPTION_FEE, SUBSCRIPTION_REFUND`.
Double-entry style with reference IDs. Corrections = reversal/adjustment entries, never edits/deletes. Add a **reconciliation check**: ledger totals = payments − refunds − payouts, exposed in admin finance and tested.

---

## 24. CUSTOMER ACCOUNT

Profile (name, email, phone, password), addresses + default, wishlist, orders, returns, refunds, reviews, notifications, saved preferences. Customer sees only own data.

---

## 25. REVIEWS & RATINGS

Rating, text, images, moderation queue, admin hide/delete/moderate, verified-purchase enforcement, one review per purchased item, aggregate ratings maintained atomically.

---

## 26. NOTIFICATIONS

Events: account created, seller invitation/approved/rejected, product approved/rejected, order placed, payment success/failed, order confirmed/shipped/delivered, cancellation, return request/approved, refund initiated/completed, settlement processed, subscription invoice/renewal/failure, low stock.
Channels: in-app, email abstraction, SMS abstraction. Use **outbox pattern** so notification failures never roll back business transactions. Template-based, retryable.

---

## 27. DATABASE MODELS (Mongoose)

User, Role, Permission, Seller, SellerDocument, SellerPlan, SellerSubscription, SubscriptionInvoice, CustomerProfile, Address, Category (with filterable attributes), Brand, Product, ProductVariant, Inventory, InventoryTransaction, Cart, CartItem, Wishlist, Coupon, CouponUsage, Order, OrderItem, SellerOrder, Payment, PaymentTransaction, WebhookEvent, Shipment, ShipmentTrackingEvent, Return, ReturnItem, Refund, RefundItem, Commission, SellerLedger, PlatformLedger, Settlement, SettlementItem, CommissionStatement, Invoice, Notification, OutboxEvent, Review, AuditLog, Configuration, ThemeConfig, Banner, HomeSection, Menu, FooterConfig, StaticPage, SiteSettings, FeatureFlag, IdempotencyKey, MediaAsset.

Indexes: email, phone, SKU, slug, sellerId, customerId, orderNumber, status, createdAt, coupon code, tracking number, `providerEventId` (unique), `idempotencyKey` (unique), plus compound indexes (e.g., `{sellerId, status, createdAt}`, `{customerId, createdAt}`).

---

## 28. TRANSACTIONS & IDEMPOTENCY

MongoDB transactions for: order creation (reserve inventory → order → sub-orders → payment → ledger), refund (refund record → item status → ledger → seller ledger → inventory), settlement (calculate → create → ledger), subscription billing. All money-moving endpoints accept `Idempotency-Key`. Use optimistic concurrency (`__v`) where relevant. Background jobs: reservation expiry, payment reconciliation, settlement run, subscription renewal, statement generation, tracking sync, abandoned cart, outbox dispatch.

---

## 29. SECURITY

Helmet, CORS allow-list, rate limiting (stricter on auth/OTP/coupon), Zod validation on every endpoint, NoSQL-injection sanitization, XSS sanitization, secure cookies, JWT expiry, refresh rotation, password hashing, authorization middleware, ownership checks, file upload validation (magic bytes, size limit, type allow-list), encrypted sensitive fields (bank/KYC), audit logging, no stack traces in production, secrets only via environment variables.

---

## 30. AUDIT LOG

Track: seller created/suspended, product approved/rejected, coupon created/changed, order cancelled, refund approved, settlement processed, financial adjustment, admin permission change, **theme published/rolled back**, **plan/commission changes**. Store actor, role, action, entity, entityId, before/after, IP/device (where legally appropriate), timestamp. Audit logs are append-only.

---

## 31. 100% API-DRIVEN DYNAMIC UI — NO HARDCODED DATA

1. **No mock, dummy, lorem-ipsum, or hardcoded** products/categories/banners/prices/menus/text in frontend code. Every list, menu, banner, filter option, and number comes from the REST API.
2. Seed data goes in only through **backend seed scripts into MongoDB**, using realistic original data and real image files processed through the same upload pipeline.
3. If the DB is empty the UI shows proper empty states — it never fabricates content.
4. One API client layer with interceptors (token refresh, error normalization). No scattered `fetch` calls.
5. Filter options (brands, colors, sizes, price min/max, rating) from `GET /api/v1/products/facets`.
6. CI/ESLint rule fails the build if sample product/user arrays appear in `src/`.

### 31.1 Dynamic theme — admin can set ANY color
Model `ThemeConfig {scope: GLOBAL|ADMIN_PORTAL|SELLER_PORTAL|CUSTOMER_PORTAL, status: DRAFT|PUBLISHED, version, tokens, createdBy, publishedAt}`.
Tokens: `primary, primaryHover, primaryContrast, secondary, accent, background, surface, surfaceAlt, border, textPrimary, textSecondary, success, warning, danger, info, link, headerBg, headerText, footerBg, footerText, buttonRadius, cardRadius, inputRadius, fontFamily (allow-list incl. Google Fonts), baseFontSize, shadowLevel, density`, `darkMode {enabled, tokens}`, `logoUrl, logoDarkUrl, faviconUrl`.
- Server validates colors (hex/rgb/hsl) and **computes WCAG contrast**; warns/rejects when text contrast < 4.5:1.
- APIs: `GET /api/v1/public/theme?scope=` (ETag/cacheable), `GET|PUT /api/v1/admin/theme/draft`, `POST /api/v1/admin/theme/publish`, `POST /api/v1/admin/theme/rollback/:version`, `POST /api/v1/admin/theme/reset`.
- Frontend injects tokens as **CSS variables** at boot; all components use variables (no hardcoded hex). Cache theme locally and revalidate with no flash of default theme.
- **Admin Theme Studio:** color pickers for every token, font picker, radius sliders, logo/favicon upload, light/dark toggle, **live preview** (header, product card, buttons, table, form), contrast warnings, mobile/tablet/desktop preview frames, Save Draft / Publish / Rollback / Reset.
- Optional seller storefront theme (limited tokens) with admin approval.

### 31.2 Dynamic content (CMS)
Homepage = ordered list of sections from `GET /api/v1/public/home`: hero banners, category strip, featured, trending, recommended, offers, brand strip, seller spotlight. Admin can **reorder, enable/disable, schedule, choose data source** (manual / rule-based / auto-trending). Header menus, mega-menu, footer, site name, currency, tax label, contacts, social links come from `SiteSettings`/`Menu`/`FooterConfig`. Category tree and filterable attributes are admin-managed. Feature flags toggle modules.

### 31.3 API standards
Versioned `/api/v1`; OpenAPI docs from Zod; uniform envelope `{success, data, meta:{page,limit,total,nextCursor}, error:{code,message,details}}`; pagination, filtering, sorting, field selection; cache headers on public endpoints.

---

## 32. PRODUCT IMAGE GALLERY & ZOOM (Flipkart/Myntra-style interaction; do NOT copy proprietary designs)

Build a reusable `ProductImageGallery`.

**Desktop**
- Left vertical thumbnail rail (scrollable); **hover or click on a thumbnail swaps the main image instantly**.
- **Hover zoom:** lens/crosshair follows the cursor and a **magnified preview pane appears beside the image** (2–3× high-res crop), smooth via `requestAnimationFrame` + transforms.
- Admin setting `gallery.layout = THUMBNAIL_RAIL | IMAGE_GRID`. Grid mode (Myntra-style): large images, hover zoom in place, click opens viewer.
- **Click → fullscreen lightbox:** next/prev, thumbnail strip, scroll/double-click zoom, drag to pan, +/−/reset, ESC to close, arrow keys, focus trap.
- Video thumbnail with play icon; plays in main area.

**Mobile/tablet**
- Swipeable carousel with dots/counter; **pinch-to-zoom + double-tap zoom** with pan and bounds; tap opens fullscreen viewer. No hover-only features on touch (`(hover: hover)` detection).

**Variants:** selecting a color swaps the gallery to that variant's images (fallback to product images).

**Image pipeline (backend):** upload → validate (type, size, dimensions, magic bytes) → malware-scan hook → `sharp` renditions `thumb 120w, small 360w, medium 640w, large 1000w, zoom 2000w` in WebP/AVIF + JPEG fallback → object-storage adapter. Product API returns `images:[{id, alt, width, height, blurHash, urls:{thumb,small,medium,large,zoom}}]`.
Frontend: `srcset/sizes`, lazy loading, blur-up placeholder, fixed aspect-ratio box (no layout shift), preload zoom image on first hover.
Seller UI: multi-upload, drag-reorder, set primary, per-variant assignment, alt text, crop/rotate, low-resolution warning (< 800px).
Accessibility/performance: alt text, keyboard-operable thumbnails, ARIA, `prefers-reduced-motion`, Lighthouse ≥ 90 on product page.

---

## 33. UI/UX

**Customer:** header, search with suggestions, categories/mega-menu, product cards, filters, product detail, cart (grouped by seller), checkout, order tracking (seller-wise), account.
**Admin:** sidebar, dashboard cards, data tables, filters, search, tabs, detail pages, status badges, charts, finance dashboards, confirmation dialogs, Theme Studio.
**Seller:** dashboard, products, inventory, orders, shipping, returns, coupons, finance, settlements, subscription/plan, statements, reports.
All portals responsive, with loading skeletons, empty states, error states, confirmation dialogs, toasts, form validation, pagination, search, filters, sorting, breadcrumbs, accessibility, keyboard navigation.

---

## 34. API DESIGN (examples; keep consistent)

```
POST /api/v1/auth/login | /refresh | /logout | /register | /forgot-password | /reset-password
POST /api/v1/admin/sellers | /:id/approve | /:id/suspend | /:id/activate
POST /api/v1/sellers/activate
GET|POST|PATCH /api/v1/seller/products
POST /api/v1/seller/inventory
GET  /api/v1/seller/orders
GET  /api/v1/seller/settlements | /statements | /subscription
POST /api/v1/cart/items
POST /api/v1/checkout/validate
POST /api/v1/orders            (Idempotency-Key)
GET  /api/v1/orders/:id
POST /api/v1/orders/:id/cancel | /return
POST /api/v1/payments/create | /webhook
POST /api/v1/refunds
GET  /api/v1/admin/finance | /commission-reports | /subscriptions
GET  /api/v1/public/theme | /home | /menus | /settings
GET  /api/v1/products | /products/facets | /products/:slug
```

---

## 35. ERROR HANDLING

Centralized handler; codes: `INVALID_CREDENTIALS, UNAUTHORIZED, FORBIDDEN, VALIDATION_ERROR, PRODUCT_NOT_FOUND, OUT_OF_STOCK, COUPON_INVALID, COUPON_EXPIRED, ORDER_NOT_CANCELLABLE, RETURN_NOT_ALLOWED, REFUND_NOT_ALLOWED, PAYMENT_FAILED, SELLER_INACTIVE, QUOTE_EXPIRED, DUPLICATE_REQUEST, THEME_CONTRAST_INVALID, PLAN_LIMIT_EXCEEDED`. No stack traces in production.

---

## 36. TESTING

**Unit:** pricing, coupon calculation, commission precedence, tax, refund allocation, settlement, inventory, all state machines, theme validation + contrast, plan proration, subscription renewal/retry, monthly statement totals, ledger reconciliation, image rendition generation.
**Integration:** auth, product creation, cart, checkout, payment, orders, returns, refunds, settlement, subscription billing.
**Authorization:** Seller A ≠ Seller B data; Customer A ≠ Customer B; customer → seller APIs denied; seller → admin APIs denied; admin sub-role restrictions.
**E2E:** register → login → browse → zoom gallery → add products from 3 sellers → coupon → checkout → payment → parent order + sub-orders → seller fulfillment → shipment → delivery → return → refund → settlement → monthly statement → admin reconciliation. Plus: admin changes theme color → customer portal reflects it.

---

## 37. EDGE CASES (must be tested before completion)

Two customers buy the last item simultaneously; payment succeeds but frontend disconnects; webhook arrives twice; checkout refreshed repeatedly; coupon at max limit; coupon expires mid-checkout; seller suspended mid-processing; product goes out of stock during checkout; one seller cancels an item in a multi-seller order; one seller ships while another is delayed; return of one item from multi-item order; returns across two sellers; refund after settlement; refund fails at gateway; settlement fails; seller negative adjustment; customer pays but order creation fails; order created but payment pending; payment retry; price changes after add-to-cart; product deleted/deactivated after add-to-cart; seller changes stock during checkout; admin changes commission after order completion; coupon disabled after order placed; cancel after shipment; return after window; damaged returned product; replacement unavailable; duplicate return request; duplicate refund request; **subscription payment fails; plan downgrade mid-cycle; theme with unreadable contrast; image upload of corrupt/oversized file; empty DB renders empty states.**

---

## 38. UI ACCEPTANCE CHECKLIST (every page)

Layout, responsive (mobile/tablet/desktop), navigation, breadcrumbs, buttons, forms, validation, loading/error/empty/success states, pagination, search, filters, sorting, modals, confirmation dialogs, accessibility, keyboard navigation, no console errors, no hardcoded data, theme tokens respected (no hardcoded colors).

---

## 39. BRD TRACEABILITY & DELIVERABLES

Produce a **Requirements Traceability Matrix**: `BRD ID | Requirement | Portal | Screen | API | Model | Workflow | Permission | Test | Status | Issue | Priority`, status ∈ `IMPLEMENTED | PARTIALLY_IMPLEMENTED | MISSING | BROKEN | NEEDS_CLARIFICATION`. No silent skips.

Deliverables: complete React frontend, Node/Express backend, Mongoose schemas, auth, RBAC, three portals, product management, inventory, cart, multi-seller checkout, coupons, payments, orders, shipping, returns, refunds, commission + subscriptions, ledger, settlements, statements, notifications, reviews, reports, audit logs, Theme Studio + CMS, image pipeline + gallery, Swagger docs, `.env.example`, seed scripts, unit/integration/E2E tests, `docker-compose.yml` (Mongo replica set, Redis, API, web), README, deployment guide.

**Seed data (via backend scripts only):** Super Admin; Sellers A/B/C (A: FREE per-order commission, B: monthly PRO, C: yearly PRO); Customers A/B; categories with attributes; ≥ 30 realistic products with multiple real images each (incl. color variants); published + draft theme; homepage sections/banners/menus; coupons (admin percentage, admin fixed, seller-specific, expired, usage-limited); orders: single-seller, multi-seller, cancelled, delivered, returned, refunded, partially refunded; finance: paid settlement, pending settlement, refund adjustment, commission records, a monthly commission statement, subscription invoices.

---

## 40. FINAL ACCEPTANCE CRITERIA

Complete only when ALL are true: three portals work independently; backend RBAC enforced; sellers cannot access other sellers' data; customers cannot access other customers' data; admin manages sellers; seller securely activates and sets own password; seller creates products and manages inventory; admin approves products and creates coupons; seller coupons follow permissions; customer buys from multiple sellers; one parent order generates multiple sub-orders; payment recorded correctly and idempotently; inventory reserved/deducted/restored correctly; valid state transitions only; shipment tracking works seller-wise; cancellation, returns, full/partial/multi-seller refunds, and refund-after-settlement work; commission (per-order, plan-based, monthly/yearly statements) correct; subscriptions bill/renew/retry correctly; settlements correct; ledger reconciles; admin sees platform financials, seller sees only own; customer sees only own orders/payments; notifications work; audit logs exist; **Theme Studio changes colors across portals via API with no redeploy; all UI data comes from API with zero hardcoded data; product gallery hover-zoom, lightbox, and mobile pinch-zoom work**; critical workflows have automated tests; no major console errors; no unauthorized API access; responsive on all devices.

**Before declaring completion:** perform a full BRD → UI → API → Database → Workflow → Finance → Permission → E2E verification and provide an honest list of remaining gaps.
