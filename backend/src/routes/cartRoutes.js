const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { optionalAuth } = require('../middlewares/authMiddleware');
const Cart = require('../models/Cart');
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

// In-memory runtime cart storage for resilient fallback
const memCarts = new Map();

// Helper to get cart from DB or memory
const getCartFromStore = async (userKey) => {
  if (!userKey || userKey === 'guest_default') return [];
  if (getDBStatus()) {
    try {
      const dbCart = await Cart.findOne({ userKey }).lean();
      if (dbCart) return dbCart.items || [];
    } catch (e) {}
  }
  return memCarts.get(userKey) || [];
};

// Helper to save cart to DB or memory
const saveCartToStore = async (userKey, items) => {
  if (!userKey || userKey === 'guest_default') return;
  if (getDBStatus()) {
    try {
      await Cart.findOneAndUpdate(
        { userKey },
        { items, updatedAt: new Date() },
        { upsert: true, new: true }
      );
    } catch (e) {}
  }
  memCarts.set(userKey, items);
};

// GET /api/v1/cart - Get live dynamic cart
router.get('/', optionalAuth, async (req, res) => {
  try {
    const userKey = getUserKey(req);
    if (!userKey) {
      return res.json({
        success: true,
        data: {
          items: [],
          totalCount: 0,
          totalAmount: 0
        }
      });
    }
    let items = await getCartFromStore(userKey);

    // Dynamic verification: check live products & stock for each cart item
    const verifiedItems = [];
    for (const item of items) {
      const product = await dataStore.getProductById(item.productId || item.id);
      if (product) {
        // Calculate max stock for (size, color)
        let maxStock = product.stock !== undefined ? Number(product.stock) : 10;
        if (product.variants && Array.isArray(product.variants) && product.variants.length > 0) {
          const match = product.variants.find(v => 
            (!item.size || v.size === item.size || v.title === item.size) &&
            (!item.color || v.color === item.color)
          );
          if (match && match.stock !== undefined) {
            maxStock = Number(match.stock);
          }
        }

        verifiedItems.push({
          ...item,
          brand: product.brand || item.brand || '',
          title: product.title || item.title,
          price: product.price !== undefined ? product.price : item.price,
          mrp: product.mrp !== undefined ? product.mrp : item.mrp,
          discountPercent: product.discountPercent !== undefined ? product.discountPercent : item.discountPercent,
          thumbnail: product.thumbnail || (product.images && product.images[0]) || item.thumbnail,
          sellerName: product.sellerName || item.sellerName,
          sellerId: product.sellerId || item.sellerId,
          availableStock: maxStock,
          inStock: maxStock > 0
        });
      }
    }

    if (verifiedItems.length !== items.length) {
      await saveCartToStore(userKey, verifiedItems);
    }

    res.json({
      success: true,
      data: {
        items: verifiedItems,
        totalCount: verifiedItems.reduce((sum, i) => sum + i.quantity, 0),
        totalAmount: verifiedItems.reduce((sum, i) => sum + (i.price * i.quantity), 0)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/cart/add - Add product to cart dynamically via API
router.post('/add', optionalAuth, async (req, res) => {
  try {
    const { productId, size = 'Standard', color = 'Default', quantity = 1 } = req.body;
    if (!productId) {
      return res.status(400).json({ success: false, error: 'Product ID is required' });
    }

    const product = await dataStore.getProductById(productId);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    // Verify stock
    let maxStock = product.stock !== undefined ? Number(product.stock) : 10;
    if (product.variants && Array.isArray(product.variants) && product.variants.length > 0) {
      const match = product.variants.find(v => 
        (!size || v.size === size || v.title === size) &&
        (!color || v.color === color)
      );
      if (match && match.stock !== undefined) {
        maxStock = Number(match.stock);
      }
    }

    if (maxStock <= 0) {
      return res.status(400).json({ 
        success: false, 
        error: `Size "${size}" is currently Out of Stock!` 
      });
    }

    let userKey = getUserKey(req);
    let assignedGuestId = null;
    if (!userKey) {
      assignedGuestId = 'gst_' + Date.now().toString(36) + '_' + Math.random().toString(36).substring(2, 10);
      userKey = 'guest_' + assignedGuestId;
      res.setHeader('x-guest-id', assignedGuestId);
    }
    const items = await getCartFromStore(userKey);
    const prodIdStr = product.id || product._id?.toString() || productId;
    const cartItemId = `${prodIdStr}_${size}_${color}`;

    const existingIndex = items.findIndex(i => i.cartItemId === cartItemId);
    const currentQty = existingIndex > -1 ? items[existingIndex].quantity : 0;
    const qtyToAdd = Math.max(1, Number(quantity) || 1);

    if (currentQty + qtyToAdd > maxStock) {
      return res.status(400).json({
        success: false,
        error: `Cannot add more. Only ${maxStock} unit(s) available for this size/color.`
      });
    }

    if (existingIndex > -1) {
      items[existingIndex].quantity += qtyToAdd;
    } else {
      items.push({
        cartItemId,
        id: prodIdStr,
        productId: prodIdStr,
        brand: product.brand || '',
        title: product.title,
        thumbnail: product.thumbnail || (product.images && product.images[0]) || '',
        price: product.price,
        mrp: product.mrp,
        discountPercent: product.discountPercent || 0,
        size,
        color,
        quantity: qtyToAdd,
        sellerId: product.sellerId || 'sel_apex',
        sellerName: product.sellerName || 'Apex Retail',
        sellerRating: product.sellerRating || 4.8
      });
    }

    await saveCartToStore(userKey, items);

    res.json({
      success: true,
      message: `Added ${product.title} (${size}) to Bag`,
      data: {
        items,
        totalCount: items.reduce((sum, i) => sum + i.quantity, 0),
        totalAmount: items.reduce((sum, i) => sum + (i.price * i.quantity), 0)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/v1/cart/update - Update cart item quantity
router.put('/update', optionalAuth, async (req, res) => {
  try {
    const { cartItemId, quantity } = req.body;
    if (!cartItemId) {
      return res.status(400).json({ success: false, error: 'cartItemId is required' });
    }

    const userKey = getUserKey(req);
    let items = await getCartFromStore(userKey);
    const newQty = Number(quantity);

    if (newQty <= 0) {
      items = items.filter(i => i.cartItemId !== cartItemId);
    } else {
      const item = items.find(i => i.cartItemId === cartItemId);
      if (item) {
        const product = await dataStore.getProductById(item.productId || item.id);
        if (product) {
          let maxStock = product.stock !== undefined ? Number(product.stock) : 10;
          if (product.variants && Array.isArray(product.variants)) {
            const match = product.variants.find(v => 
              (!item.size || v.size === item.size || v.title === item.size) &&
              (!item.color || v.color === item.color)
            );
            if (match && match.stock !== undefined) {
              maxStock = Number(match.stock);
            }
          }
          if (newQty > maxStock) {
            return res.status(400).json({
              success: false,
              error: `Only ${maxStock} unit(s) available in stock.`
            });
          }
        }
        item.quantity = newQty;
      }
    }

    await saveCartToStore(userKey, items);

    res.json({
      success: true,
      data: {
        items,
        totalCount: items.reduce((sum, i) => sum + i.quantity, 0),
        totalAmount: items.reduce((sum, i) => sum + (i.price * i.quantity), 0)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/cart/remove/:cartItemId - Remove single item from cart
router.delete('/remove/:cartItemId', optionalAuth, async (req, res) => {
  try {
    const userKey = getUserKey(req);
    let items = await getCartFromStore(userKey);
    items = items.filter(i => i.cartItemId !== req.params.cartItemId);
    await saveCartToStore(userKey, items);

    res.json({
      success: true,
      message: 'Item removed from bag',
      data: {
        items,
        totalCount: items.reduce((sum, i) => sum + i.quantity, 0),
        totalAmount: items.reduce((sum, i) => sum + (i.price * i.quantity), 0)
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/cart/clear - Clear entire cart
router.delete('/clear', optionalAuth, async (req, res) => {
  try {
    const userKey = getUserKey(req);
    await saveCartToStore(userKey, []);

    res.json({
      success: true,
      message: 'Cart cleared successfully',
      data: { items: [], totalCount: 0, totalAmount: 0 }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
