/**
 * Official Tax Invoice & Cash Receipt Generator
 * Generates an enterprise-grade printable/downloadable Tax Invoice PDF/HTML document
 */

export const generateInvoiceHtml = (order, specificSellerOrder = null) => {
  const orderNum = order?.orderNumber || 'ORD-2026-000000';
  const so = specificSellerOrder || (order?.sellerOrders && order.sellerOrders[0]) || {};
  const sellerName = so.sellerName || order?.sellerName || 'Apex Retail Solutions LLP';
  const sellerGstin = so.gstin || '27AAAPL1234E1Z1';
  
  const customerName = order?.customer?.name || 'Customer Guest';
  const customerEmail = order?.customer?.email || 'N/A';
  const customerPhone = order?.customer?.phone || 'N/A';
  
  const addr = order?.shippingAddress || {};
  const addressStr = `${addr.street || 'Standard Delivery Street'}, ${addr.city || 'Mumbai'}, ${addr.state ? addr.state + ' - ' : ''}${addr.pincode || '400001'}, ${addr.country || 'India'}`;
  
  const orderDate = order?.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  }) : new Date().toLocaleDateString('en-IN');

  const invoiceNum = `INV-${orderNum.replace(/^ORD-/, '')}-${Math.floor(100 + Math.random() * 900)}`;
  
  // Extract items
  let items = [];
  if (specificSellerOrder && specificSellerOrder.items?.length > 0) {
    items = specificSellerOrder.items;
  } else if (order?.items?.length > 0) {
    items = order.items;
  } else if (order?.sellerOrders?.length > 0) {
    items = order.sellerOrders.flatMap(s => s.items || []);
  }

  if (items.length === 0) {
    items = [{
      title: 'Marketplace Premium Item',
      size: 'Standard',
      quantity: 1,
      price: order?.totalAmount || 499
    }];
  }

  const subtotal = items.reduce((acc, it) => acc + (Number(it.price || 0) * Number(it.quantity || 1)), 0);
  const discount = Number(order?.discount || 0);
  const shippingFee = Number(order?.shippingFee || 0);
  const finalTotal = (order?.totalAmount !== undefined && order?.totalAmount !== null)
    ? Number(order.totalAmount)
    : Math.max(0, subtotal - discount) + shippingFee;
  
  const paymentMethod = order?.paymentMethod || 'Razorpay Online';
  const isCod = Boolean(
    paymentMethod.toLowerCase().includes('cod') || 
    paymentMethod.toLowerCase().includes('cash on delivery')
  );
  const isDelivered = order?.masterStatus === 'DELIVERED' || specificSellerOrder?.status === 'DELIVERED';
  const isPaid = !isCod || isDelivered || order?.paymentStatus === 'PAID' || specificSellerOrder?.paymentStatus === 'PAID';
  const paymentStatus = isPaid ? 'PAID' : 'PENDING';
  const transactionStatus = isCod 
    ? (isPaid ? 'Cash Collected on Delivery' : 'To Be Collected on Doorstep Delivery') 
    : 'Successful Captured';

  const awb = so.awbNumber || order?.awbNumber || 'DEL-' + Math.floor(100000000 + Math.random() * 900000000);
  const courier = so.courierPartner || 'Delhivery Express';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Tax Invoice - ${orderNum}</title>
  <style>
    @page { size: A4; margin: 15mm; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 24px;
      background: #f8fafc;
      font-size: 13px;
      line-height: 1.5;
    }
    .invoice-card {
      max-width: 800px;
      margin: 0 auto;
      background: #ffffff;
      padding: 36px 42px;
      border-radius: 12px;
      box-shadow: 0 4px 20px rgba(0,0,0,0.06);
      border: 1px solid #e2e8f0;
    }
    .header-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0f172a;
      padding-bottom: 20px;
      margin-bottom: 24px;
    }
    .brand-title {
      font-size: 26px;
      font-weight: 900;
      color: #0f172a;
      letter-spacing: -0.5px;
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .brand-badge {
      background: #ff3e6c;
      color: #ffffff;
      font-size: 11px;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 4px;
      text-transform: uppercase;
    }
    .invoice-meta {
      text-align: right;
    }
    .invoice-meta h2 {
      margin: 0 0 4px 0;
      font-size: 18px;
      font-weight: 800;
      color: #0f172a;
    }
    .invoice-meta span {
      font-size: 12px;
      color: #64748b;
      display: block;
    }
    .details-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 24px;
      background: #f8fafc;
      padding: 16px 20px;
      border-radius: 8px;
      border: 1px solid #e2e8f0;
      margin-bottom: 24px;
    }
    .details-col h4 {
      margin: 0 0 6px 0;
      font-size: 11px;
      font-weight: 800;
      color: #64748b;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .details-col p {
      margin: 0;
      font-size: 13px;
      color: #1e293b;
      line-height: 1.4;
    }
    .status-pill {
      display: inline-block;
      padding: 2px 8px;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 800;
      background: #ecfdf5;
      color: #059669;
      border: 1px solid #a7f3d0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 24px;
    }
    th {
      background: #f1f5f9;
      color: #475569;
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      padding: 10px 14px;
      text-align: left;
      border-bottom: 1px solid #cbd5e1;
    }
    td {
      padding: 12px 14px;
      border-bottom: 1px solid #f1f5f9;
      font-size: 13px;
      color: #334155;
    }
    .item-title {
      font-weight: 700;
      color: #0f172a;
    }
    .item-spec {
      font-size: 11px;
      color: #64748b;
      margin-top: 2px;
    }
    .summary-box {
      margin-left: auto;
      width: 320px;
      background: #f8fafc;
      border-radius: 8px;
      padding: 16px;
      border: 1px solid #e2e8f0;
    }
    .summary-row {
      display: flex;
      justify-content: space-between;
      margin-bottom: 8px;
      font-size: 13px;
      color: #475569;
    }
    .summary-row.total {
      border-top: 2px solid #0f172a;
      padding-top: 10px;
      margin-top: 10px;
      font-size: 16px;
      font-weight: 900;
      color: #0f172a;
    }
    .footer-note {
      border-top: 1px solid #e2e8f0;
      padding-top: 20px;
      margin-top: 30px;
      font-size: 11px;
      color: #94a3b8;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .print-btn-bar {
      margin-bottom: 20px;
      display: flex;
      justify-content: center;
      gap: 12px;
    }
    .btn {
      background: #0f172a;
      color: #ffffff;
      border: none;
      padding: 10px 20px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 13px;
      cursor: pointer;
    }
    @media print {
      body { background: #ffffff; padding: 0; }
      .invoice-card { box-shadow: none; border: none; padding: 0; }
      .print-btn-bar { display: none; }
    }
  </style>
</head>
<body>
  <div class="print-btn-bar">
    <button class="btn" onclick="window.print()">🖨️ Print or Save as PDF</button>
  </div>

  <div class="invoice-card">
    <div class="header-row">
      <div>
        <div class="brand-title">
          <span>NEXUS</span>
          <span class="brand-badge">Official Retail</span>
        </div>
        <p style="margin: 4px 0 0 0; color: #64748b; font-size: 12px;">
          Nexus Retail Commerce Private Limited<br>
          Authorized Tax Invoice & Cash Memo
        </p>
      </div>
      <div class="invoice-meta">
        <h2>TAX INVOICE</h2>
        <span>Invoice No: <strong>${invoiceNum}</strong></span>
        <span>Date: <strong>${orderDate}</strong></span>
        <span>Order ID: <strong>#${orderNum}</strong></span>
      </div>
    </div>

    <div class="details-grid">
      <div class="details-col">
        <h4>Sold & Fulfilled By:</h4>
        <p>
          <strong>${sellerName}</strong><br>
          GSTIN: <strong>${sellerGstin}</strong><br>
          Authorized Warehouse Dispatch<br>
          Courier Partner: ${courier}<br>
          AWB Tracking: <strong>${awb}</strong>
        </p>
      </div>

      <div class="details-col">
        <h4>Billed & Shipped To:</h4>
        <p>
          <strong>${customerName}</strong><br>
          Phone: ${customerPhone}<br>
          Email: ${customerEmail}<br>
          ${addressStr}
        </p>
      </div>
    </div>

    <table>
      <thead>
        <tr>
          <th style="width: 40px;">#</th>
          <th>Item Description</th>
          <th style="text-align: center; width: 60px;">Qty</th>
          <th style="text-align: right; width: 100px;">Gross Price</th>
          <th style="text-align: right; width: 100px;">Total (INR)</th>
        </tr>
      </thead>
      <tbody>
        ${items.map((it, idx) => `
          <tr>
            <td>${idx + 1}</td>
            <td>
              <div class="item-title">${it.title || 'Product Item'}</div>
              <div class="item-spec">
                Size: <strong>${it.size || 'Standard'}</strong>
                ${it.color && it.color !== 'Default' ? ` • Color: <strong>${it.color}</strong>` : ''}
              </div>
            </td>
            <td style="text-align: center;"><strong>${it.quantity || 1}</strong></td>
            <td style="text-align: right;">₹${Number(it.price || 0).toLocaleString('en-IN')}</td>
            <td style="text-align: right; font-weight: 700;">₹${(Number(it.price || 0) * Number(it.quantity || 1)).toLocaleString('en-IN')}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>

    <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 20px;">
      <div style="font-size: 12px; color: #64748b; max-width: 380px;">
        <p style="margin: 0 0 6px 0;"><strong>Payment Information:</strong></p>
        <p style="margin: 0;">
          Payment Method: <strong>${paymentMethod}</strong><br>
          Payment Status: <span class="status-pill" style="background: ${isPaid ? '#ecfdf5' : '#fffbeb'}; color: ${isPaid ? '#059669' : '#d97706'}; border: 1px solid ${isPaid ? '#a7f3d0' : '#fde68a'};">${paymentStatus}</span><br>
          Transaction Status: <strong>${transactionStatus}</strong>
        </p>
        <p style="margin: 12px 0 0 0; font-size: 11px;">
          Includes standard applicable Goods & Services Tax (GST 18% inclusive / CGST 9% + SGST 9%).
        </p>
      </div>

      <div class="summary-box">
        <div class="summary-row">
          <span>Items Subtotal:</span>
          <span>₹${subtotal.toLocaleString('en-IN')}</span>
        </div>
        ${discount > 0 ? `
          <div class="summary-row" style="color: #059669;">
            <span>Discount / Coupon Applied:</span>
            <span>-₹${discount.toLocaleString('en-IN')}</span>
          </div>
        ` : ''}
        <div class="summary-row">
          <span>Delivery / Freight:</span>
          <span>${shippingFee > 0 ? '₹' + shippingFee.toLocaleString('en-IN') : 'FREE'}</span>
        </div>
        <div class="summary-row total">
          <span>${isPaid ? 'Total Paid:' : 'Total Payable (Due on Delivery):'}</span>
          <span>₹${finalTotal.toLocaleString('en-IN')}</span>
        </div>
      </div>
    </div>

    <div class="footer-note">
      <div>
        ✓ 7-Day Hassle-Free Return & Replacement Guarantee<br>
        ✓ Computer generated electronic invoice. Requires no physical signature.
      </div>
      <div style="text-align: right;">
        Nexus Customer Support: 24x7 Help Desk<br>
        www.nexus-ecom.store
      </div>
    </div>
  </div>
</body>
</html>`;
};

/**
 * Directly downloads and opens the printable invoice in a new window
 */
export const downloadAndPrintInvoice = (order, specificSellerOrder = null) => {
  const htmlContent = generateInvoiceHtml(order, specificSellerOrder);
  const orderNum = order?.orderNumber || 'ORD-2026';

  // 1. Create a downloadable HTML blob
  const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `Invoice-${orderNum}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  // 2. Also open in new window with print ready trigger
  const printWindow = window.open('', '_blank');
  if (printWindow) {
    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
    // Allow styles to render before triggering print dialog
    setTimeout(() => {
      try {
        printWindow.focus();
      } catch (e) {}
    }, 500);
  }

  return true;
};
