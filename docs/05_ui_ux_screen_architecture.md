# Screen-by-Screen UI & Component Architecture
## Multi-Vendor E-Commerce Marketplace Platform
**Design System:** Modern Premium Glassmorphism & High-Contrast Typography (Tailored for Mobile, Tablet, Desktop, and 4K)  
**Framework:** React.js 19+ (Vite)  
**Iconography & Micro-interactions:** Lucide React icons with fluid micro-animations

---

## 1. Customer Storefront Experience

```mermaid
graph LR
    Home[Homepage & Discovery] --> Search[Search & Faceted PLP]
    Search --> PDP[Product Detail Page & Buybox]
    PDP --> Cart[Multi-Seller Cart]
    Cart --> Checkout[5-Step Checkout]
    Checkout --> Confirmation[Order Confirmation]
    Confirmation --> Tracking[Visual Order Tracking]
```

### 1.1 Global Header & Navigation
- **Top Utility Bar:** Delivery Pincode Selector (`"Deliver to: Mumbai 400001"`), Seller Onboarding CTA (`"Become a Seller"`), Help & Language toggle.
- **Main Nav Bar:**
  - Marketplace Logo with vibrant modern accent.
  - Category Mega-Menu dropdown supporting 3-tier hierarchy with promotional banners.
  - Search Bar with instant autocomplete suggestions, recent queries, and search-in-category selector.
  - User Controls: Wishlist counter badge, Multi-Seller Cart counter badge with live total preview popover, User Account dropdown (Orders, Addresses, Profile, Logout).
- **Mobile Responsive Drawer:** Hamburger menu containing full category hierarchy, user shortcuts, and dark/light mode toggle.

### 1.2 Homepage Sections (Configurable via Admin CMS)
1. **Hero Promotional Carousel:** High-impact banners with responsive aspect ratios, direct deep-links, and auto-play controls.
2. **Category Icon Rails:** Quick-access circular badges with smooth horizontal scroll for mobile screens.
3. **Flash Sales & Deals Widget:** Live countdown timer with progress bar showing `% Claimed`.
4. **Multi-Vendor Showcase:** Highlighted top-rated sellers with verified seller badges and best-selling product carousels.
5. **Trending & Recently Viewed:** Algorithmic product recommendation rows.
6. **Trust & Safety Footer:** Safe payments, genuine product guarantee, easy 7-day returns, and regulatory links.

### 1.3 Product Listing Page (PLP) & Search Results
- **Sidebar Faceted Filter Panel (Desktop) / Slide-over Drawer (Mobile):**
  - Category tree breadcrumbs.
  - Price Range Slider with dual numerical inputs.
  - Dynamic Category Attributes (e.g. Size checkboxes, Color swatches, Brand multi-select).
  - Customer Rating filter ($4\star$ and above).
  - Seller filter with verified badge indicators.
  - Availability toggle (`In Stock Only`).
- **Product Results Grid (Responsive 2 to 5 columns):**
  - High-res product thumbnail with secondary image on hover.
  - Brand name, verified seller badge, product title (truncated cleanly to 2 lines).
  - Price display: Effective Selling Price, Strikethrough MRP, Discount Badge (`"42% OFF"`).
  - Star rating with total review count.
  - Quick `"Add to Cart"` floating button with instant variant picker popover.

### 1.4 Product Detail Page (PDP) & Seller Buybox
- **Image Gallery:** Thumbnails reel + main high-res image container with magnifying lens zoom and video embed support.
- **Title & Header:** Brand link, Product Title, SKU, Rating summary with verified buyer badge.
- **Dynamic Variant Picker:**
  - Visual color chips (with out-of-stock strikethrough).
  - Size buttons with real-time stock hints (`"Only 2 left!"`).
- **Seller Buybox Card:**
  - Sold by: `[Seller Trade Name]` with verified checkmark and seller rating score ($4.8/5 \star$).
  - Estimated delivery date based on customer's detected or input pincode.
  - Return policy badge: `"7 Days Replacement / Return"`.
  - Primary CTAs: Full-width `"Add to Cart"` and high-contrast `"Buy Now"`.
- **Content Tabs:**
  - Product Specifications (dynamic key-value table).
  - Long Description & Material care.
  - Customer Reviews breakdown with rating distribution bars and user-uploaded customer photos.

### 1.5 Multi-Seller Shopping Cart
- **Seller-Grouped Item Cards:** Unlike traditional single stores, items are visibly partitioned into **Seller Packages**:
  - `Package 1: Dispatched by Alpha Sports` (Items A, B)
  - `Package 2: Dispatched by Elite Fashion` (Item C)
- **Inline Controls:** Quantity steppers, `"Move to Wishlist"`, `"Remove"`.
- **Order Summary Sidebar (Sticky):**
  - Items Subtotal, Total MRP, Bag Discount.
  - Seller Shipping Charges breakdown (with free shipping thresholds).
  - Estimated Taxes.
  - Coupon Code input with instant discount calculation.
  - Total Payable amount and primary `"Proceed to Checkout"` CTA.

### 1.6 5-Step Frictionless Checkout Flow
1. **Step 1 - Delivery Address:** Select from saved addresses or add new address with automated city/state resolution from Indian 6-digit Pincode.
2. **Step 2 - Delivery Options:** Standard vs Express delivery speed per seller package.
3. **Step 3 - Order Review:** Final inspection of split seller packages and estimated delivery windows.
4. **Step 4 - Secure Payment:**
   - UPI (Google Pay, PhonePe, Paytm, QR scan).
   - Credit/Debit Cards with Tokenization compliance.
   - Net Banking with top bank quick-pick icons.
   - Cash on Delivery (COD) with OTP verification if enabled.
5. **Step 5 - Order Success:** Master Order confirmation with split shipment timelines.

### 1.7 Customer Account & Order Tracking
- **Interactive Multi-Package Tracking Stepper:**
  $$\text{Ordered} \longrightarrow \text{Confirmed} \longrightarrow \text{Packed} \longrightarrow \text{Shipped (AWB)} \longrightarrow \text{Out for Delivery} \longrightarrow \text{Delivered}$$
- **Post-Purchase Actions:**
  - Download GST Tax Invoice (PDF).
  - Cancel Item / Order (prior to shipping).
  - Request Return / Exchange (with photo upload modal).
  - Write a Review.

---

## 2. Seller Portal Experience

```mermaid
graph TD
    Dashboard[Seller Dashboard]
    Dashboard --> Onboarding[KYC & Bank Setup]
    Dashboard --> Catalog[Product & Variant Manager]
    Dashboard --> Inventory[Stock Matrix & Transactions]
    Dashboard --> Orders[Fulfillment & AWB Generator]
    Dashboard --> Finance[Settlement Ledger & Commission Statements]
```

### 2.1 Onboarding & KYC Wizard
- **Progress Tracker:** 4-stage guided stepper:
  1. *Business Details:* Legal entity name, trade name, registered address.
  2. *Tax Information:* GSTIN input (auto-populates trade name via API), PAN number.
  3. *Bank Verification:* IFSC code (fetches branch/bank name), Account number, Beneficiary name.
  4. *Document Vault:* Drag-and-drop upload for PAN card, GST certificate, and cancelled cheque.

### 2.2 Seller Dashboard Command Center
- **Key Metric KPI Cards:**
  - Today's Revenue (with % delta vs yesterday).
  - Pending Orders to Pack (with urgent SLA timers).
  - Active Listings & Out-of-Stock items.
  - Return / Cancellation Rate gauge.
- **Sales & Orders Chart:** Interactive area chart showing 30-day GMV and units sold.
- **Recent Orders Queue:** Quick-action table to jump straight to packaging.

### 2.3 Product & Variant Manager
- **Product Master Table:** Search, filter by category/status, sort by stock/sales.
- **Add/Edit Product Interface:**
  - Category selector triggers dynamic schema rendering (e.g. selecting *Footwear* injects *UK/India Shoe Size*, *Outer Material*, *Closure Type*).
  - Variant Matrix Generator: Enter attribute values (e.g. Colors: Black, Navy; Sizes: S, M, L) to auto-generate 6 SKU rows with individual price, MRP, and stock inputs.
  - Media Manager: Drag-and-drop multi-image upload with thumbnail reordering.

### 2.4 Inventory & Stock Matrix
- Real-time table showing `SKU`, `Title`, `Available Stock`, `Reserved in Checkout`, and `Threshold`.
- Inline quick-edit for stock counts with instant blur-saving.
- Complete Stock Transaction Drawer showing every subtraction by order ID or addition by restock.

### 2.5 Order Fulfillment & Shipping Center
- **Status Tabs:** `New Orders`, `Ready to Pack`, `Ready to Ship`, `In Transit`, `Delivered`, `Cancelled/Returned`.
- **Fulfillment Actions:**
  - One-click `"Pack Order"` $\rightarrow$ Generates standard GST Tax Invoice and Packing Slip.
  - `"Request Pickup & Generate AWB"` $\rightarrow$ Calls courier API, returns Air Waybill and printable thermal shipping label.
  - Bulk Manifest generation for courier driver handoff.

### 2.6 Financials & Settlement Ledger
- **Wallet Overview:**
  - Current Unsettled Balance (orders delivered, within 7-day return escrow).
  - Ready for Payout (cleared return window).
  - Lifetime Settled Payouts.
- **Itemized Ledger Statement:** Line-by-line view of every sale showing:
  $$\text{Item Gross} - \text{Platform Commission} - \text{GST on Comm} - \text{TCS/TDS} = \text{Net Payout}$$
- Downloadable monthly GST reconciliation reports.

---

## 3. Super Admin Command Center

### 3.1 Platform Overview
- **Executive GMV Dashboard:** Total Marketplace GMV, Net Platform Revenue (Commissions earned), Active Sellers, Total Orders, Open Disputes.
- **Real-time Alert Bar:** Pending seller approvals, products awaiting moderation, high-risk cancellations.

### 3.2 Seller Governance & Compliance Reviewer
- Master seller directory with filtering by status (`PENDING`, `APPROVED`, `SUSPENDED`).
- KYC Document Inspector: Split-screen view showing submitted business details alongside high-res document viewer with `"Verify"`, `"Reject"`, and `"Request Re-upload"` actions.

### 3.3 Product Moderation Queue
- Side-by-side comparison of seller-submitted product details, category alignment, image quality, and pricing sanity.
- Batch action controls to approve 50+ products simultaneously.

### 3.4 Dynamic Category & Attribute Builder
- Tree visualizer for category taxonomy.
- Dynamic form builder to attach new custom attributes (text, number, select, multi-select) to any category node.

### 3.5 Commission Rules Engine
- Matrix configurator setting commission rates by Category, Brand, or specific Seller contract.
- Priority assignment and preview simulator (`"Calculate commission for ₹2,000 electronics item"`).

### 3.6 Settlement Batch Dispatcher
- Scans all delivered orders exceeding return escrow window.
- Generates payout batch with downloadable NEFT/RTGS bank upload files or direct 1-click RazorpayX/Cashfree payout trigger.
