const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { optionalAuth, protect, authorize } = require('../middlewares/authMiddleware');

// ================= DYNAMIC ADVERTISEMENTS ROUTES ================= //

// GET /api/v1/marketing/advertisements (or /api/marketing/advertisements)
router.get('/advertisements', optionalAuth, async (req, res) => {
  try {
    const { sellerId, status, view } = req.query;
    const isAdmin = req.user && (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN');
    const isSeller = req.user && req.user.role === 'SELLER';

    let filter = {};
    if (sellerId) {
      filter.sellerId = sellerId;
    } else if (isSeller && req.query.own === 'true') {
      filter.sellerId = req.user.sellerId;
    }

    if (status) {
      filter.status = status;
    }

    // Auto-expire check
    await dataStore.autoExpireAdvertisements();

    let list = await dataStore.getAdvertisements(filter);

    // If public storefront view, only return approved & active banners that have not expired
    if (!isAdmin && view !== 'admin_manage') {
      list = list.filter(a => 
        a.active !== false && 
        (!a.status || a.status === 'APPROVED') && 
        !dataStore.isAdExpired(a)
      );
    }

    res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/marketing/advertisements (Admin direct publish OR Seller campaign proposal - Protected)
router.post('/advertisements', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const { title } = req.body;
    if (!title) {
      return res.status(400).json({ success: false, error: 'Banner title is required' });
    }

    const adData = { ...req.body };

    // Workflow: If submitted by seller, mark PENDING_APPROVAL and inactive until Admin reviews
    if (req.user && req.user.role === 'SELLER') {
      adData.sellerId = req.user.sellerId;
      adData.sellerName = req.user.tradeName || req.user.name;
      adData.status = 'PENDING_APPROVAL';
      adData.active = false;
    } else if (!adData.status) {
      adData.status = 'APPROVED';
      adData.active = true;
    }

    const created = await dataStore.addAdvertisement(adData);
    res.status(201).json({
      success: true,
      message: adData.status === 'PENDING_APPROVAL'
        ? 'Sponsored ad campaign submitted for Admin approval'
        : 'Advertisement published successfully',
      data: created
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/marketing/advertisements/:id/approval (Admin approve/reject seller campaign)
router.patch('/advertisements/:id/approval', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const { status, feedback } = req.body;
    if (!['APPROVED', 'REJECTED', 'PENDING_APPROVAL'].includes(status)) {
      return res.status(400).json({ success: false, error: 'Status must be APPROVED or REJECTED' });
    }
    const updated = await dataStore.updateAdvertisementStatus(req.params.id, status, feedback || '');
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Advertisement not found' });
    }
    res.json({
      success: true,
      message: status === 'APPROVED' ? 'Sponsored banner approved and published' : 'Campaign rejected',
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/v1/marketing/advertisements/:id (Admin or Seller update banner details - Protected)
router.put('/advertisements/:id', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const updated = await dataStore.updateAdvertisement(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Advertisement banner not found' });
    }
    res.json({
      success: true,
      message: 'Advertisement banner updated successfully',
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/marketing/advertisements/:id/toggle (Protected)
router.patch('/advertisements/:id/toggle', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const updated = await dataStore.toggleAdvertisement(req.params.id);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Advertisement not found' });
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/marketing/advertisements/:id (Protected)
router.delete('/advertisements/:id', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    await dataStore.deleteAdvertisement(req.params.id);
    res.json({ success: true, message: 'Advertisement banner removed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ================= DYNAMIC COUPONS ROUTES ================= //

// GET /api/v1/marketing/coupons (or /api/marketing/coupons)
router.get('/coupons', async (req, res) => {
  try {
    const { sellerId } = req.query;
    const list = await dataStore.getCoupons(sellerId);
    res.json({ success: true, count: list.length, data: list });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/marketing/coupons (Admin/Seller create coupons - Protected)
router.post('/coupons', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const { code, value } = req.body;
    if (!code || value === undefined) {
      return res.status(400).json({ success: false, error: 'Coupon code and value are required' });
    }
    const created = await dataStore.addCoupon(req.body);
    res.status(201).json({ success: true, data: created });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// PUT /api/v1/marketing/coupons/:id (Protected)
router.put('/coupons/:id', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const updated = await dataStore.updateCoupon(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Coupon not found' });
    }
    res.json({ success: true, message: 'Coupon updated successfully', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/marketing/coupons/:id/toggle (Protected)
router.patch('/coupons/:id/toggle', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const updated = await dataStore.toggleCoupon(req.params.id);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Coupon not found' });
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/marketing/coupons/:id (Protected)
router.delete('/coupons/:id', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    await dataStore.deleteCoupon(req.params.id);
    res.json({ success: true, message: 'Coupon deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/marketing/coupons/validate
router.post('/coupons/validate', async (req, res) => {
  try {
    const { code, subtotal, sellerId } = req.body;
    if (!code) {
      return res.status(400).json({ success: false, error: 'Coupon code is required' });
    }
    const validation = await dataStore.validateCoupon(code, subtotal, sellerId);
    if (!validation.valid) {
      return res.status(400).json({ success: false, error: validation.error });
    }
    res.json({
      success: true,
      coupon: validation.coupon,
      discount: validation.discount,
      message: validation.message
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
