const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { optionalAuth } = require('../middlewares/authMiddleware');
const Wishlist = require('../models/Wishlist');
const { getDBStatus } = require('../config/db');

// Helper to determine session user key
const getUserKey = (req) => {
  if (req.user && (req.user._id || req.user.id || req.user.email)) {
    return 'user_' + (req.user._id || req.user.id || req.user.email).toString();
  }
  const guestHeader = req.headers['x-guest-id'] || req.headers['guest-id'] || req.query.guestId;
  if (guestHeader && String(guestHeader).trim() !== '' && String(guestHeader).trim() !== 'guest_default') {
    return 'guest_' + String(guestHeader).trim();
  }
  return null;
};

// In-memory runtime storage for resilient offline fallback
const memWishlists = new Map();

// Helper to get wishlist from DB or memory
const getWishlistFromStore = async (userKey) => {
  if (!userKey || userKey === 'guest_default') return [];
  if (getDBStatus()) {
    try {
      const dbWishlist = await Wishlist.findOne({ userKey }).lean();
      if (dbWishlist) return dbWishlist.productIds || [];
    } catch (e) {}
  }
  return memWishlists.get(userKey) || [];
};

// Helper to save wishlist to DB or memory
const saveWishlistToStore = async (userKey, productIds) => {
  if (!userKey || userKey === 'guest_default') return [];
  const uniqueIds = [...new Set(productIds.filter(Boolean))];
  if (getDBStatus()) {
    try {
      await Wishlist.findOneAndUpdate(
        { userKey },
        { productIds: uniqueIds, updatedAt: new Date() },
        { upsert: true, new: true }
      );
    } catch (e) {}
  }
  memWishlists.set(userKey, uniqueIds);
  return uniqueIds;
};

// GET /api/v1/wishlist - Get live wishlist
router.get('/', optionalAuth, async (req, res) => {
  try {
    const userKey = getUserKey(req);
    if (!userKey) {
      return res.json({
        success: true,
        count: 0,
        data: [],
        products: []
      });
    }
    const productIds = await getWishlistFromStore(userKey);

    // Populate live products
    const products = [];
    for (const pId of productIds) {
      const prod = await dataStore.getProductById(pId);
      if (prod) {
        products.push(prod);
      }
    }

    res.json({
      success: true,
      count: productIds.length,
      data: productIds,
      products
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/wishlist/toggle - Toggle add or remove from wishlist
router.post('/toggle', optionalAuth, async (req, res) => {
  try {
    const productId = req.body.productId || req.body.id;
    if (!productId) {
      return res.status(400).json({ success: false, error: 'Product ID is required' });
    }

    const prodIdStr = String(productId).trim();
    let userKey = getUserKey(req);
    if (!userKey) {
      const assignedGuestId = 'gst_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
      userKey = 'guest_' + assignedGuestId;
      res.setHeader('x-guest-id', assignedGuestId);
    }
    let productIds = await getWishlistFromStore(userKey);

    const exists = productIds.includes(prodIdStr);
    let inWishlist = false;

    if (exists) {
      productIds = productIds.filter(id => id !== prodIdStr);
      inWishlist = false;
    } else {
      productIds.push(prodIdStr);
      inWishlist = true;
    }

    const updated = await saveWishlistToStore(userKey, productIds);

    res.json({
      success: true,
      inWishlist,
      message: inWishlist ? 'Saved to Wishlist ❤️' : 'Removed from Wishlist',
      count: updated.length,
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/wishlist/add (or POST /api/v1/wishlist) - Add product to wishlist
router.post(['/', '/add'], optionalAuth, async (req, res) => {
  try {
    const productId = req.body.productId || req.body.id;
    if (!productId) {
      return res.status(400).json({ success: false, error: 'Product ID is required' });
    }

    const prodIdStr = String(productId).trim();
    let userKey = getUserKey(req);
    if (!userKey) {
      const assignedGuestId = 'gst_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
      userKey = 'guest_' + assignedGuestId;
      res.setHeader('x-guest-id', assignedGuestId);
    }
    let productIds = await getWishlistFromStore(userKey);

    if (!productIds.includes(prodIdStr)) {
      productIds.push(prodIdStr);
    }

    const updated = await saveWishlistToStore(userKey, productIds);

    res.json({
      success: true,
      inWishlist: true,
      message: 'Product added to Wishlist',
      count: updated.length,
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/wishlist/clear - Clear entire wishlist
router.delete('/clear', optionalAuth, async (req, res) => {
  try {
    const userKey = getUserKey(req);
    await saveWishlistToStore(userKey, []);

    res.json({
      success: true,
      message: 'Wishlist cleared',
      count: 0,
      data: []
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/wishlist/:productId (or /remove/:productId) - Remove item from wishlist
router.delete(['/:productId', '/remove/:productId'], optionalAuth, async (req, res) => {
  try {
    const prodIdStr = String(req.params.productId).trim();
    const userKey = getUserKey(req);
    let productIds = await getWishlistFromStore(userKey);

    productIds = productIds.filter(id => id !== prodIdStr);
    const updated = await saveWishlistToStore(userKey, productIds);

    res.json({
      success: true,
      inWishlist: false,
      message: 'Product removed from Wishlist',
      count: updated.length,
      data: updated
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
