/**
 * Centralized Pricing & Money Calculation Service
 * Implements Section 12 of the Master Prompt:
 * - Pure integer arithmetic in minor currency units (paise: 1 INR = 100 paise)
 * - Pro-rata coupon allocation with remainder rounding
 * - Multi-seller sub-order splitting
 * - Platform commission and net seller payable calculations
 * - Complete audit trail of allocations stored on items
 */

const toPaise = (rupees) => Math.round(Number(rupees || 0) * 100);
const toRupees = (paise) => Number((Number(paise || 0) / 100).toFixed(2));

/**
 * Calculate multi-vendor checkout pricing breakdown
 * 
 * @param {Array} items Array of { productId, title, price, mrp, quantity, sellerId, sellerName, taxRate, ... }
 * @param {Object} options { coupon: { code, type, value, maxDiscount, fundedBy, sellerId }, shippingPolicy, destinationState, originState }
 * @returns {Object} Full breakdown with integer paise and rupees
 */
const calculateCheckoutPricing = (items = [], options = {}) => {
  if (!items || items.length === 0) {
    throw new Error('Cannot calculate pricing for empty cart');
  }

  const { coupon = null, shippingFeeRupees = 0, defaultCommissionRate = 10 } = options;

  // 1. Calculate base items subtotal and group by seller
  let totalItemSubtotalPaise = 0;
  const sellerBuckets = {};

  const processedItems = items.map((item, index) => {
    const qty = Math.max(1, parseInt(item.quantity || 1, 10));
    const unitPricePaise = toPaise(item.price);
    const unitMrpPaise = toPaise(item.mrp || item.price);
    const itemSubtotalPaise = unitPricePaise * qty;
    const taxRate = Number(item.taxRate !== undefined ? item.taxRate : 18);
    const sellerId = item.sellerId || 'sel_default';
    const sellerName = item.sellerName || 'Marketplace Seller';

    totalItemSubtotalPaise += itemSubtotalPaise;

    if (!sellerBuckets[sellerId]) {
      sellerBuckets[sellerId] = {
        sellerId,
        sellerName,
        items: [],
        subtotalPaise: 0,
        discountPaise: 0,
        taxPaise: 0,
        shippingPaise: 0,
        commissionRate: defaultCommissionRate,
        commissionPaise: 0,
        sellerPayablePaise: 0,
        totalPaise: 0
      };
    }

    const itemRecord = {
      index,
      productId: item.productId || item.id || item._id,
      title: item.title,
      thumbnail: item.thumbnail,
      sku: item.sku || '',
      size: item.size || 'Standard',
      color: item.color || 'Default',
      quantity: qty,
      unitPricePaise,
      unitMrpPaise,
      itemSubtotalPaise,
      taxRate,
      sellerId,
      sellerName,
      // Allocations to be computed
      allocatedCouponDiscountPaise: 0,
      fundedBy: 'NONE',
      taxPaise: 0,
      finalItemTotalPaise: 0
    };

    sellerBuckets[sellerId].items.push(itemRecord);
    sellerBuckets[sellerId].subtotalPaise += itemSubtotalPaise;

    return itemRecord;
  });

  // 2. Calculate Total Coupon Discount in paise
  let totalCouponDiscountPaise = 0;
  let couponFundedBy = 'ADMIN';

  if (coupon && coupon.isActive !== false) {
    couponFundedBy = coupon.fundedBy || 'ADMIN';
    if (coupon.type === 'PERCENTAGE') {
      const discount = Math.round((totalItemSubtotalPaise * Number(coupon.value)) / 100);
      const capPaise = coupon.maxDiscount ? toPaise(coupon.maxDiscount) : Infinity;
      totalCouponDiscountPaise = Math.min(discount, capPaise);
    } else {
      // Fixed amount
      totalCouponDiscountPaise = Math.min(toPaise(coupon.value), totalItemSubtotalPaise);
    }
  }

  // 3. Pro-rata Allocation of Coupon Discount across items with exact remainder handling
  let allocatedSoFarPaise = 0;
  if (totalCouponDiscountPaise > 0 && totalItemSubtotalPaise > 0) {
    for (let i = 0; i < processedItems.length; i++) {
      const item = processedItems[i];
      if (i === processedItems.length - 1) {
        // Last item absorbs any rounding remainder
        item.allocatedCouponDiscountPaise = totalCouponDiscountPaise - allocatedSoFarPaise;
      } else {
        const share = Math.round((item.itemSubtotalPaise / totalItemSubtotalPaise) * totalCouponDiscountPaise);
        item.allocatedCouponDiscountPaise = share;
        allocatedSoFarPaise += share;
      }
      item.fundedBy = couponFundedBy;
    }
  }

  // 4. Calculate Tax & Final Item Totals per item
  let totalTaxPaise = 0;
  processedItems.forEach(item => {
    const taxableAmountPaise = Math.max(0, item.itemSubtotalPaise - item.allocatedCouponDiscountPaise);
    // Backward GST formula: or Forward GST: Forward calculation on discounted taxable basis
    const tax = Math.round((taxableAmountPaise * item.taxRate) / 100);
    item.taxPaise = tax;
    item.finalItemTotalPaise = taxableAmountPaise + tax;
    totalTaxPaise += tax;
  });

  // 5. Aggregate to Seller Sub-orders
  const sellerKeys = Object.keys(sellerBuckets);
  const totalShippingPaise = toPaise(shippingFeeRupees);
  // Distribute shipping across sellers (or per seller if applicable)
  let allocatedShippingSoFar = 0;

  sellerKeys.forEach((sellerId, idx) => {
    const bucket = sellerBuckets[sellerId];
    bucket.items.forEach(item => {
      bucket.discountPaise += item.allocatedCouponDiscountPaise;
      bucket.taxPaise += item.taxPaise;
    });

    if (idx === sellerKeys.length - 1) {
      bucket.shippingPaise = totalShippingPaise - allocatedShippingSoFar;
    } else {
      const perSellerShipping = Math.round(totalShippingPaise / sellerKeys.length);
      bucket.shippingPaise = perSellerShipping;
      allocatedShippingSoFar += perSellerShipping;
    }

    bucket.totalPaise = bucket.subtotalPaise - bucket.discountPaise + bucket.taxPaise + bucket.shippingPaise;

    // Platform commission is calculated on item net sale before shipping
    const commissionBasis = Math.max(0, bucket.subtotalPaise - (couponFundedBy === 'SELLER' ? bucket.discountPaise : 0));
    bucket.commissionPaise = Math.round((commissionBasis * bucket.commissionRate) / 100);

    // If coupon is ADMIN funded, seller gets compensated for coupon discount!
    // Net seller payable = (Subtotal - (if seller funded discount)) + Shipping - Commission
    const sellerDiscountDeduction = couponFundedBy === 'SELLER' ? bucket.discountPaise : 0;
    bucket.sellerPayablePaise = Math.max(0, (bucket.subtotalPaise - sellerDiscountDeduction) + bucket.taxPaise + bucket.shippingPaise - bucket.commissionPaise);
  });

  // 6. Platform summary
  const subtotalPaise = totalItemSubtotalPaise;
  const discountPaise = totalCouponDiscountPaise;
  const finalTotalPaise = subtotalPaise - discountPaise + totalTaxPaise + totalShippingPaise;

  const totalCommissionPaise = Object.values(sellerBuckets).reduce((acc, b) => acc + b.commissionPaise, 0);
  const totalSellerPayablePaise = Object.values(sellerBuckets).reduce((acc, b) => acc + b.sellerPayablePaise, 0);

  return {
    subtotal: toRupees(subtotalPaise),
    subtotalPaise,
    discount: toRupees(discountPaise),
    discountPaise,
    couponCode: coupon ? coupon.code : null,
    couponFundedBy,
    tax: toRupees(totalTaxPaise),
    taxPaise: totalTaxPaise,
    shipping: toRupees(totalShippingPaise),
    shippingPaise: totalShippingPaise,
    total: toRupees(finalTotalPaise),
    totalPaise: finalTotalPaise,
    platformCommissionPaise: totalCommissionPaise,
    platformCommission: toRupees(totalCommissionPaise),
    totalSellerPayablePaise,
    totalSellerPayable: toRupees(totalSellerPayablePaise),
    items: processedItems,
    sellerOrders: Object.values(sellerBuckets).map(b => ({
      ...b,
      subtotal: toRupees(b.subtotalPaise),
      discount: toRupees(b.discountPaise),
      tax: toRupees(b.taxPaise),
      shipping: toRupees(b.shippingPaise),
      total: toRupees(b.totalPaise),
      commission: toRupees(b.commissionPaise),
      sellerPayable: toRupees(b.sellerPayablePaise)
    }))
  };
};

module.exports = {
  toPaise,
  toRupees,
  calculateCheckoutPricing
};
