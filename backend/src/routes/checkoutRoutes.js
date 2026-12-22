const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const { calculateCheckoutPricing } = require('../services/pricingService');
const dataStore = require('../utils/dataStore');
const Coupon = require('../models/Coupon');
const { getDBStatus } = require('../config/db');

// In-memory quote cache (TTL 15 mins)
const activeQuotes = new Map();

/**
 * POST /api/v1/checkout/validate (Master Prompt Section 11, Step 1)
 * Server-side cart re-validation & accurate price quote generation
 */
router.post('/validate', async (req, res) => {
  try {
    const { items, couponCode, shippingAddress } = req.body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, error: 'Checkout cart cannot be empty' });
    }

    const allProducts = await dataStore.getAllProducts();
    const allSellers = await dataStore.getSellers();

    // 1. Validate each product and seller status
    const validatedItems = [];
    for (const item of items) {
      const productId = item.productId || item.id || item._id;
      const product = allProducts.find(p => p.id === productId || p._id === productId || p.slug === productId);

      if (!product) {
        return res.status(400).json({
          success: false,
          error: `Product "${item.title || productId}" is no longer available in the marketplace.`
        });
      }

      if (product.status === 'OUT_OF_STOCK' || product.stock < (item.quantity || 1)) {
        return res.status(400).json({
          success: false,
          error: `Item "${product.title}" has insufficient stock. Only ${product.stock} available.`
        });
      }

      // Check seller status
      const seller = allSellers.find(s => s.sellerId === product.sellerId);
      if (seller && (seller.status === 'SUSPENDED' || seller.status === 'INACTIVE')) {
        return res.status(400).json({
          success: false,
          error: `Products from store "${seller.businessName || product.sellerName}" cannot be ordered currently because the store is inactive.`
        });
      }

      // Always use canonical server-side price (never trust client price)
      validatedItems.push({
        productId: product.id || product._id,
        title: product.title,
        thumbnail: product.thumbnail,
        sku: product.sku || '',
        price: product.price,
        mrp: product.mrp,
        quantity: item.quantity || 1,
        sellerId: product.sellerId,
        sellerName: product.sellerName,
        taxRate: product.taxRate !== undefined ? product.taxRate : 18
      });
    }

    // 2. Coupon Validation
    let activeCoupon = null;
    if (couponCode) {
      const cleanCode = couponCode.trim().toUpperCase();
      if (getDBStatus()) {
        activeCoupon = await Coupon.findOne({ code: cleanCode, isActive: true });
      } else {
        const coupons = dataStore.coupons || [];
        activeCoupon = coupons.find(c => c.code === cleanCode && c.isActive);
      }

      if (!activeCoupon) {
        // Fallback default coupons for instant testing
        if (cleanCode === 'SAVE10') {
          activeCoupon = { code: 'SAVE10', type: 'PERCENTAGE', value: 10, maxDiscount: 500, fundedBy: 'ADMIN' };
        } else if (cleanCode === 'NEXUS50' || cleanCode === 'SAVE300') {
          activeCoupon = { code: cleanCode, type: 'FIXED', value: cleanCode === 'SAVE300' ? 300 : 50, fundedBy: 'ADMIN' };
        } else {
          return res.status(400).json({ success: false, error: `Coupon "${cleanCode}" is invalid or expired` });
        }
      }
    }

    // 3. Centralized Financial Arithmetic (Section 12)
    const quote = calculateCheckoutPricing(validatedItems, {
      coupon: activeCoupon,
      shippingFeeRupees: validatedItems.length > 0 ? 0 : 0, // Free delivery policy
      defaultCommissionRate: 10
    });

    // 4. Generate Quote ID with 15-minute TTL
    const quoteId = `QUOTE_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;
    const quoteRecord = {
      quoteId,
      expiresAt: new Date(Date.now() + 15 * 60 * 1000),
      quote,
      validatedItems,
      shippingAddress
    };

    activeQuotes.set(quoteId, quoteRecord);

    res.json({
      success: true,
      quoteId,
      validUntil: quoteRecord.expiresAt,
      pricing: quote
    });
  } catch (error) {
    console.error('[Checkout Validate Error]:', error);
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
