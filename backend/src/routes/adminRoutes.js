const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { protect, authorize } = require('../middlewares/authMiddleware');
const Product = require('../models/Product');
const Seller = require('../models/Seller');
const Settlement = require('../models/Settlement');
const { getDBStatus } = require('../config/db');

// Strict Role-Based Access Control: Admin only
router.use(protect, authorize('ADMIN', 'SUPER_ADMIN'));

// GET /api/v1/admin/metrics
router.get('/metrics', async (req, res) => {
  try {
    const products = await dataStore.getAllProducts();
    const orders = await dataStore.getAllOrders();
    const sellers = await dataStore.getSellers();

    const gmv = orders.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const totalItemsOrdered = orders.reduce((sum, o) => {
      return sum + (o.sellerOrders || []).reduce((sSum, so) => {
        return sSum + (so.items || []).reduce((iSum, itm) => iSum + (itm.quantity || 1), 0);
      }, 0);
    }, 0);

    const platformCommission = orders.reduce((sum, o) => {
      return sum + (o.sellerOrders || []).reduce((sSum, so) => sSum + (so.commissionAmount || 0), 0);
    }, 0);

    const lowStockCount = products.filter(p => p.stock <= (p.lowStockThreshold || 5)).length;
    const pendingApprovalCount = products.filter(p => p.status === 'PENDING_APPROVAL').length;
    const activeSellersCount = sellers.filter(s => s.status === 'ACTIVE' || s.status === 'APPROVED').length;

    res.json({
      success: true,
      data: {
        gmv: parseFloat(gmv.toFixed(2)),
        platformCommission: parseFloat(platformCommission.toFixed(2)),
        totalOrders: orders.length,
        totalItemsOrdered,
        totalProducts: products.length,
        pendingApprovalCount,
        lowStockCount,
        activeSellers: activeSellersCount
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/admin/sellers (List all sellers with statuses)
router.get('/sellers', async (req, res) => {
  try {
    const sellers = await dataStore.getSellers();
    res.json({ success: true, count: sellers.length, data: sellers });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/admin/sellers/:sellerId/status (Approve, Suspend, Activate Seller)
router.patch('/sellers/:sellerId/status', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { status, suspensionReason } = req.body;

    const validStatuses = ['ACTIVE', 'APPROVED', 'SUSPENDED', 'REJECTED', 'INACTIVE', 'PENDING'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ success: false, error: `Invalid status. Must be one of: ${validStatuses.join(', ')}` });
    }

    if (getDBStatus()) {
      const updated = await Seller.findOneAndUpdate(
        { sellerId },
        {
          $set: {
            status,
            suspensionReason: suspensionReason || ''
          }
        },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, error: 'Seller not found in database' });
      return res.json({ success: true, message: `Seller status set to ${status}`, data: updated });
    }

    // In-memory fallback
    const sellers = await dataStore.getSellers();
    const seller = sellers.find(s => s.sellerId === sellerId);
    if (!seller) {
      return res.status(404).json({ success: false, error: 'Seller not found' });
    }

    seller.status = status;
    if (suspensionReason) seller.suspensionReason = suspensionReason;

    res.json({
      success: true,
      message: `Seller status updated to ${status}`,
      data: seller
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/admin/sellers/:sellerId/cycle (Configure Seller Commission Rate, Commission Cycle, and Settlement Cycle)
router.patch('/sellers/:sellerId/cycle', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { commissionRate, commissionCycle, settlementCycle, cycleMonths, bankDetails } = req.body;

    const validCycles = ['MONTHLY', 'QUARTERLY', 'YEARLY'];
    if (commissionCycle && !validCycles.includes(commissionCycle)) {
      return res.status(400).json({ success: false, error: 'Invalid commissionCycle. Must be MONTHLY, QUARTERLY, or YEARLY' });
    }
    if (settlementCycle && !validCycles.includes(settlementCycle)) {
      return res.status(400).json({ success: false, error: 'Invalid settlementCycle. Must be MONTHLY, QUARTERLY, or YEARLY' });
    }

    const updatedSeller = await dataStore.updateSellerCycle(sellerId, {
      commissionRate,
      commissionCycle,
      settlementCycle,
      cycleMonths: cycleMonths || (commissionCycle === 'MONTHLY' ? 1 : commissionCycle === 'YEARLY' ? 12 : 3),
      bankDetails
    });

    if (!updatedSeller) {
      return res.status(404).json({ success: false, error: 'Seller not found' });
    }

    res.json({
      success: true,
      message: `Updated ${updatedSeller.tradeName} commission to ${updatedSeller.commissionRate}% (${updatedSeller.commissionCycle} cycle)`,
      data: updatedSeller
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/admin/sellers/:sellerId/settle-payout (Record payout transfer for seller period)
router.post('/sellers/:sellerId/settle-payout', async (req, res) => {
  try {
    const { sellerId } = req.params;
    const { periodLabel, periodType, periodStart, periodEnd, grossSales, commissionRate, commissionCut, netPayout, utrNumber, notes } = req.body;

    const result = await dataStore.recordSellerSettlement(sellerId, {
      periodLabel,
      periodType,
      periodStart,
      periodEnd,
      grossSales,
      commissionRate,
      commissionCut,
      netPayout,
      utrNumber: utrNumber || `UTR${Date.now()}`,
      notes
    });

    if (!result.success) {
      return res.status(404).json({ success: false, error: result.error || 'Failed to record payout' });
    }

    // Also persist in Settlement collection if DB active
    if (getDBStatus()) {
      try {
        await Settlement.create({
          settlementId: result.settlement.settlementId,
          sellerId,
          sellerName: result.seller.businessName || result.seller.tradeName,
          periodStart: result.settlement.periodStart,
          periodEnd: result.settlement.periodEnd,
          grossSalesPaise: Math.round(Number(grossSales || 0) * 100),
          commissionPaise: Math.round(Number(commissionCut || 0) * 100),
          netPayablePaise: Math.round(Number(netPayout || 0) * 100),
          status: 'TRANSFERRED',
          utrNumber: result.settlement.utrNumber,
          transferredAt: new Date(),
          processedBy: req.user?.email || 'ADMIN',
          remarks: notes || `Payout transfer for ${periodLabel}`
        });
      } catch (err) {}
    }

    res.json({
      success: true,
      message: `Payout of ₹${Number(netPayout).toLocaleString('en-IN')} transferred to ${result.seller.tradeName}`,
      data: result
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/admin/products/pending (List products awaiting catalog approval)
router.get('/products/pending', async (req, res) => {
  try {
    let pendingProducts = [];
    if (getDBStatus()) {
      pendingProducts = await Product.find({ status: 'PENDING_APPROVAL' });
    } else {
      pendingProducts = (dataStore.products || []).filter(p => p.status === 'PENDING_APPROVAL');
    }
    res.json({ success: true, count: pendingProducts.length, data: pendingProducts });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/admin/products/:productId/approval (Approve or Reject product submission)
router.patch('/products/:productId/approval', async (req, res) => {
  try {
    const { productId } = req.params;
    const { status, rejectionReason } = req.body; // 'APPROVED' or 'REJECTED'

    if (!['APPROVED', 'REJECTED'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Status must be APPROVED or REJECTED' });
    }

    const finalStatus = status === 'APPROVED' ? 'ACTIVE' : 'REJECTED';

    if (getDBStatus()) {
      const updated = await Product.findOneAndUpdate(
        { $or: [{ _id: productId }, { id: productId }, { slug: productId }] },
        {
          $set: {
            status: finalStatus,
            rejectionReason: rejectionReason || ''
          }
        },
        { new: true }
      );
      if (!updated) return res.status(404).json({ success: false, error: 'Product not found' });
      return res.json({ success: true, message: `Product ${status.toLowerCase()} successfully`, data: updated });
    }

    const product = (dataStore.products || []).find(p => p.id === productId || p.slug === productId);
    if (!product) return res.status(404).json({ success: false, error: 'Product not found' });

    product.status = finalStatus;
    if (rejectionReason) product.rejectionReason = rejectionReason;

    res.json({
      success: true,
      message: `Product ${status.toLowerCase()} successfully`,
      data: product
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/admin/settlements/generate (Trigger payout settlement batch)
router.post('/settlements/generate', async (req, res) => {
  try {
    const { sellerId } = req.body;
    const sellers = await dataStore.getSellers();
    const targetSellers = sellerId ? sellers.filter(s => s.sellerId === sellerId) : sellers;

    const settlementsCreated = [];
    for (const seller of targetSellers) {
      const settlementId = `SETTLE-${Date.now().toString().slice(-6)}-${seller.sellerId.slice(-4).toUpperCase()}`;
      const record = {
        settlementId,
        sellerId: seller.sellerId,
        sellerName: seller.businessName || seller.tradeName,
        periodStart: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        periodEnd: new Date(),
        grossSalesPaise: Math.round((seller.totalSales || 50000) * 100),
        commissionPaise: Math.round(((seller.totalSales || 50000) * (seller.commissionRate || 10) / 100) * 100),
        netPayablePaise: Math.round(((seller.totalSales || 50000) * (1 - (seller.commissionRate || 10) / 100)) * 100),
        status: 'PENDING',
        bankDetailsSnapshot: seller.bankDetails || {}
      };

      if (getDBStatus()) {
        const saved = await Settlement.create(record);
        settlementsCreated.push(saved);
      } else {
        if (!dataStore.settlements) dataStore.settlements = [];
        dataStore.settlements.push(record);
        settlementsCreated.push(record);
      }
    }

    res.json({
      success: true,
      message: `Generated ${settlementsCreated.length} settlement records`,
      data: settlementsCreated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
