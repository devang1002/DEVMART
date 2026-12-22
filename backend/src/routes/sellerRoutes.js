const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { protect, authorize, requireSellerScope, optionalAuth } = require('../middlewares/authMiddleware');
const { manualAdjustStock } = require('../services/inventoryService');
const InventoryTransaction = require('../models/InventoryTransaction');
const Ledger = require('../models/Ledger');
const Settlement = require('../models/Settlement');
const User = require('../models/User');
const { getDBStatus } = require('../config/db');

// GET /api/v1/sellers (Public/Admin: list approved sellers)
router.get('/', async (req, res) => {
  try {
    const sellers = await dataStore.getSellers();
    res.json({ success: true, count: sellers.length, data: sellers });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/sellers (Admin onboarding)
router.post('/', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { 
      tradeName, 
      businessName, 
      email, 
      phone, 
      gstin, 
      pan, 
      commissionRate,
      commissionCycle,
      settlementCycle,
      cycleMonths,
      bankDetails,
      password
    } = req.body;

    if (!tradeName || !email || !phone) {
      return res.status(400).json({ success: false, error: 'Trade Name, Email, and Phone are required' });
    }

    const cleanEmail = email.toLowerCase().trim();

    // Strictly prevent using Super Admin account as a seller contact
    if (getDBStatus()) {
      const existingAdmin = await User.findOne({ email: cleanEmail });
      if (existingAdmin && (existingAdmin.role === 'ADMIN' || existingAdmin.role === 'SUPER_ADMIN')) {
        return res.status(400).json({
          success: false,
          error: 'Cannot use Super Admin email address for seller onboarding. Please enter the merchant partner’s own business email.'
        });
      }
    } else {
      const existingMemAdmin = (dataStore.users || []).find(u => u.email?.toLowerCase() === cleanEmail && (u.role === 'ADMIN' || u.role === 'SUPER_ADMIN'));
      if (existingMemAdmin) {
        return res.status(400).json({
          success: false,
          error: 'Cannot use Super Admin email address for seller onboarding. Please enter the merchant partner’s own business email.'
        });
      }
    }

    const seller = await dataStore.addSeller({
      tradeName,
      businessName: businessName || tradeName,
      email,
      phone,
      gstin: gstin || '27AAAPL1234E1Z1',
      pan: pan || 'AAAPL1234E',
      commissionRate: Number(commissionRate) || 12,
      commissionCycle: commissionCycle || 'QUARTERLY',
      settlementCycle: settlementCycle || commissionCycle || 'QUARTERLY',
      cycleMonths: Number(cycleMonths) || (commissionCycle === 'MONTHLY' ? 1 : commissionCycle === 'YEARLY' ? 12 : 3),
      bankDetails: bankDetails || {},
      password: password || 'seller123'
    });

    res.status(201).json({ success: true, data: seller });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/v1/sellers/:sellerId (Update Seller Profile, KYC, Bank & Cycle)
router.put('/:sellerId', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { sellerId } = req.params;
    const updateData = req.body;

    if (updateData.email) {
      const cleanEmail = updateData.email.toLowerCase().trim();
      if (getDBStatus()) {
        const adminUser = await User.findOne({ email: cleanEmail, role: { $in: ['ADMIN', 'SUPER_ADMIN'] } });
        if (adminUser) {
          return res.status(400).json({
            success: false,
            error: 'Cannot assign Super Admin email address to a seller organization.'
          });
        }
      }
    }

    const updated = await dataStore.updateSeller(sellerId, updateData);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Seller not found' });
    }

    res.json({ success: true, message: 'Seller profile updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/sellers/:sellerId (Delete Seller Organization)
router.delete('/:sellerId', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { sellerId } = req.params;
    const result = await dataStore.deleteSeller(sellerId);
    res.json({ success: true, message: 'Seller organization deleted successfully', data: result });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/sellers/:sellerId (Storefront profile or Seller self-view)
router.get('/:sellerId', optionalAuth, async (req, res) => {
  try {
    const sellers = await dataStore.getSellers();
    const seller = sellers.find(s => 
      s.sellerId === req.params.sellerId || 
      s.id === req.params.sellerId || 
      (s._id && s._id.toString() === req.params.sellerId)
    );
    if (!seller) {
      return res.status(404).json({ success: false, error: 'Seller not found' });
    }
    res.json({ success: true, data: seller });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/sellers/:sellerId/products (Seller's own products)
router.get('/:sellerId/products', optionalAuth, async (req, res) => {
  try {
    const { sellerId } = req.params;
    // If authenticated as seller, verify no cross-tenant snooping
    if (req.user && req.user.role === 'SELLER' && req.user.sellerId !== sellerId) {
      return res.status(403).json({ success: false, error: 'Access denied to other seller products' });
    }
    const products = await dataStore.getAllProducts({ sellerId });
    res.json({ success: true, count: products.length, data: products });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/sellers/:sellerId/orders (Seller's isolated orders)
router.get('/:sellerId/orders', protect, requireSellerScope, async (req, res) => {
  try {
    const { sellerId } = req.params;
    const allOrders = await dataStore.getAllOrders();
    const sellerOrders = allOrders
      .filter(o => o.sellerOrders && o.sellerOrders.some(so => so.sellerId === sellerId))
      .map(o => ({
        ...o,
        sellerOrders: o.sellerOrders.filter(so => so.sellerId === sellerId)
      }));
    res.json({ success: true, count: sellerOrders.length, data: sellerOrders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/sellers/:sellerId/metrics (Seller's private analytics)
router.get('/:sellerId/metrics', protect, requireSellerScope, async (req, res) => {
  try {
    const { sellerId } = req.params;
    const products = await dataStore.getAllProducts({ sellerId });
    const allOrders = await dataStore.getAllOrders();

    const matchingSubOrders = [];
    allOrders.forEach(o => {
      o.sellerOrders?.forEach(so => {
        if (so.sellerId === sellerId) {
          matchingSubOrders.push(so);
        }
      });
    });

    const grossSales = matchingSubOrders.reduce((sum, so) => sum + (so.subtotal || 0), 0);
    const platformCommission = matchingSubOrders.reduce((sum, so) => sum + (so.commissionAmount || 0), 0);
    const netEarnings = matchingSubOrders.reduce((sum, so) => sum + (so.netSellerPayable || 0), 0);
    const lowStockCount = products.filter(p => p.stock <= 5).length;
    const pendingOrdersCount = matchingSubOrders.filter(so => so.status !== 'DELIVERED').length;

    const sellers = await dataStore.getSellers();
    const seller = sellers.find(s => s.sellerId === sellerId) || {};

    res.json({
      success: true,
      data: {
        sellerId,
        grossSales,
        platformCommission,
        netEarnings,
        commissionRate: seller.commissionRate || 10,
        commissionCycle: seller.commissionCycle || 'QUARTERLY',
        settlementCycle: seller.settlementCycle || 'QUARTERLY',
        cycleMonths: seller.cycleMonths || 3,
        bankDetails: seller.bankDetails || {},
        settlementHistory: seller.settlementHistory || [],
        totalProducts: products.length,
        lowStockCount,
        pendingOrdersCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/sellers/:sellerId/inventory/:productId (Atomic Stock Adjustment)
router.patch('/:sellerId/inventory/:productId', protect, requireSellerScope, async (req, res) => {
  try {
    const { sellerId, productId } = req.params;
    const { stock, note } = req.body;

    if (stock === undefined || isNaN(stock)) {
      return res.status(400).json({ success: false, error: 'Valid stock number is required' });
    }

    const updated = await manualAdjustStock({
      productId,
      newStock: parseInt(stock, 10),
      actorId: req.user._id ? req.user._id.toString() : req.user.id,
      actorRole: req.user.role,
      note: note || `Stock adjustment by ${sellerId}`
    });

    res.json({
      success: true,
      message: 'Inventory updated successfully',
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/sellers/:sellerId/ledger (Financial ledger entries)
router.get('/:sellerId/ledger', protect, requireSellerScope, async (req, res) => {
  try {
    const { sellerId } = req.params;
    let ledgerEntries = [];
    if (getDBStatus()) {
      ledgerEntries = await Ledger.find({ sellerId }).sort({ createdAt: -1 });
    }
    res.json({
      success: true,
      count: ledgerEntries.length,
      data: ledgerEntries
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/sellers/:sellerId/settlements (Seller payouts history)
router.get('/:sellerId/settlements', protect, requireSellerScope, async (req, res) => {
  try {
    const { sellerId } = req.params;
    let settlements = [];
    if (getDBStatus()) {
      settlements = await Settlement.find({ sellerId }).sort({ createdAt: -1 }).lean();
    }
    const sellers = await dataStore.getSellers();
    const seller = sellers.find(s => s.sellerId === sellerId);
    if (seller && Array.isArray(seller.settlementHistory)) {
      // Merge unique settlements
      const existingIds = new Set(settlements.map(s => s.settlementId));
      seller.settlementHistory.forEach(sh => {
        if (!existingIds.has(sh.settlementId)) {
          settlements.push(sh);
        }
      });
    }
    res.json({
      success: true,
      count: settlements.length,
      data: settlements
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/sellers/:sellerId/orders/:orderNumber/status (Seller update fulfillment state)
router.patch('/:sellerId/orders/:orderNumber/status', protect, requireSellerScope, async (req, res) => {
  try {
    const { sellerId, orderNumber } = req.params;
    const { status, awbNumber, courierPartner } = req.body;

    const allowedStatuses = ['ORDER_CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED'];
    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}` });
    }

    const updated = await dataStore.updateSellerOrderStatus(orderNumber, sellerId, status, { awbNumber, courierPartner });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Order or seller sub-order not found' });
    }

    res.json({
      success: true,
      message: `Fulfillment status updated to ${status}`,
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/sellers/:sellerId/bank-details (Seller updates their payout bank details)
router.patch('/:sellerId/bank-details', protect, requireSellerScope, async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { accountNumber, ifsc, bankName, holderName } = req.body;

    if (!accountNumber || !ifsc || !bankName || !holderName) {
      return res.status(400).json({
        success: false,
        error: 'Account Number, IFSC, Bank Name, and Holder Name are all required'
      });
    }

    const updated = await dataStore.updateSellerCycle(sellerId, {
      bankDetails: {
        accountNumber: String(accountNumber).trim(),
        ifsc: String(ifsc).trim().toUpperCase(),
        bankName: String(bankName).trim(),
        holderName: String(holderName).trim()
      }
    });

    if (!updated) {
      return res.status(404).json({ success: false, error: 'Seller not found' });
    }

    res.json({
      success: true,
      message: 'Bank payout details updated successfully',
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;

