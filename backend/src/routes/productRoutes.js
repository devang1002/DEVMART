const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { optionalAuth, protect, authorize } = require('../middlewares/authMiddleware');
const Product = require('../models/Product');
const { getDBStatus } = require('../config/db');

// GET /api/v1/products/facets (Master Prompt Section 9 & 31: Dynamic Filter Options)
router.get('/facets', async (req, res) => {
  try {
    const products = await dataStore.getAllProducts();
    const categories = [...new Set(products.map(p => p.category).filter(Boolean))];
    const brands = [...new Set(products.map(p => p.brand).filter(Boolean))];
    const sellers = [...new Set(products.map(p => ({ sellerId: p.sellerId, sellerName: p.sellerName })))];
    const prices = products.map(p => p.price).filter(p => typeof p === 'number');

    res.json({
      success: true,
      data: {
        categories,
        brands,
        sellers,
        priceRange: {
          min: prices.length ? Math.min(...prices) : 0,
          max: prices.length ? Math.max(...prices) : 100000
        },
        ratings: [4.5, 4.0, 3.5, 3.0]
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/products/check-stock (Live dynamic stock verification for high concurrency)
router.post('/check-stock', async (req, res) => {
  try {
    const { items } = req.body;
    if (!items || !Array.isArray(items)) {
      return res.status(400).json({ success: false, error: 'Items array is required' });
    }

    const results = [];
    let allInStock = true;

    for (const item of items) {
      const pId = item.productId || item.id;
      const prod = await dataStore.getProductById(pId);
      if (!prod) {
        results.push({
          productId: pId,
          size: item.size,
          requestedQty: item.quantity || 1,
          availableStock: 0,
          inStock: false,
          message: 'Product no longer exists'
        });
        allInStock = false;
        continue;
      }

      let available = prod.stock;
      if (prod.variants && prod.variants.length > 0 && item.size) {
        const variant = prod.variants.find(v => (v.size || v.title) === item.size);
        if (variant) {
          available = variant.stock !== undefined ? Number(variant.stock) : prod.stock;
        }
      }

      const reqQty = Number(item.quantity) || 1;
      const isAvailable = available >= reqQty;
      if (!isAvailable) {
        allInStock = false;
      }

      results.push({
        productId: pId,
        size: item.size,
        requestedQty: reqQty,
        availableStock: available,
        inStock: isAvailable,
        message: available === 0 
          ? `Size ${item.size || 'Standard'} is Out of Stock` 
          : (available < reqQty 
              ? `Only ${available} unit(s) available in size ${item.size || 'Standard'}` 
              : `In Stock (${available} units)`)
      });
    }

    res.json({
      success: true,
      allInStock,
      items: results
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/products (Catalog listing with filters)
router.get('/', optionalAuth, async (req, res) => {
  try {
    const { category, search, sellerId, brand, minPrice, maxPrice, status, sort } = req.query;

    let products = await dataStore.getAllProducts({ category, search, sellerId });

    // Storefront vs Admin/Seller filtering
    const isAdmin = req.user && (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN');
    const isSeller = req.user && req.user.role === 'SELLER';

    if (isAdmin) {
      // Admin sees everything unless a specific status is requested
      if (status) {
        products = products.filter(p => p.status === status);
      }
    } else if (isSeller) {
      // Seller sees ALL of their own products (even if PENDING_APPROVAL/DRAFT/INACTIVE) + all ACTIVE store products
      const mySellerId = req.user.sellerId;
      if (status) {
        products = products.filter(p => p.status === status);
      } else {
        products = products.filter(p => (mySellerId && p.sellerId === mySellerId) || !p.status || p.status === 'ACTIVE' || p.status === 'APPROVED');
      }
    } else {
      // Storefront (Customers/Guests): Only active or approved products
      if (status) {
        products = products.filter(p => p.status === status);
      } else {
        products = products.filter(p => !p.status || p.status === 'ACTIVE' || p.status === 'APPROVED');
      }
    }

    if (brand) {
      products = products.filter(p => p.brand && p.brand.toLowerCase() === brand.toLowerCase());
    }

    if (minPrice) {
      products = products.filter(p => p.price >= Number(minPrice));
    }

    if (maxPrice) {
      products = products.filter(p => p.price <= Number(maxPrice));
    }

    // Sorting
    if (sort === 'price_asc') {
      products.sort((a, b) => a.price - b.price);
    } else if (sort === 'price_desc') {
      products.sort((a, b) => b.price - a.price);
    } else if (sort === 'rating') {
      products.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    // Network HTTP Caching Optimization for Fast Revalidations
    res.set('Cache-Control', 'public, max-age=5, stale-while-revalidate=20');
    res.json({ success: true, count: products.length, data: products });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/products/categories/list
router.get('/categories/list', async (req, res) => {
  try {
    const categories = await dataStore.getCategories();
    res.json({ success: true, data: categories });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/products/:id
router.get('/:id', async (req, res) => {
  try {
    const product = await dataStore.getProductById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: product });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/products (Admin/Seller product submission with Bearer token authentication)
router.post('/', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const productData = { ...req.body };

    // Attach sellerId if seller is authenticated
    if (req.user && req.user.role === 'SELLER' && req.user.sellerId) {
      productData.sellerId = req.user.sellerId;
    }
    // Default to ACTIVE so newly added products are immediately published and stay in catalog
    if (!productData.status) {
      productData.status = 'ACTIVE';
    }

    const newProd = await dataStore.addProduct(productData);
    res.status(201).json({
      success: true,
      message: 'Product published successfully',
      data: newProd
    });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/products/:id/stock (Restock or adjust - Protected)
router.patch('/:id/stock', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const delta = req.body.delta !== undefined ? req.body.delta : req.body.quantityChange;
    const updated = await dataStore.updateProductStock(req.params.id, Number(delta) || 0);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PUT /api/v1/products/:id (Admin/Seller: Edit product - Protected)
router.put('/:id', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const updated = await dataStore.updateProduct(req.params.id, req.body);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/products/delete-all (Admin only — bulk wipe all products - Protected)
router.delete('/delete-all', protect, authorize('ADMIN', 'SUPER_ADMIN'), async (req, res) => {
  try {
    const Product = require('../models/Product');
    const result = await Product.deleteMany({});
    // Clear in-memory cache
    if (dataStore.clearProductCache) await dataStore.clearProductCache();
    res.json({ success: true, message: `Deleted ${result.deletedCount} products from the catalog.`, deletedCount: result.deletedCount });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/v1/products/:id (Admin/Seller: Delete product - Protected)
router.delete('/:id', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    await dataStore.deleteProduct(req.params.id);
    res.json({ success: true, message: 'Product removed' });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/products/:id/reviews (Customer submits review with rating, comments & photos)
router.post('/:id/reviews', optionalAuth, async (req, res) => {
  try {
    const { rating, title, comment, photos, userName } = req.body;
    if (!comment || !rating) {
      return res.status(400).json({ success: false, error: 'Rating and review comment are required' });
    }

    const reviewPayload = {
      userId: req.user ? (req.user.id || req.user._id) : (req.body.userId || 'usr_cust_' + Date.now().toString().slice(-4)),
      userName: req.user ? req.user.name : (userName || 'Verified Buyer'),
      rating: Number(rating),
      title: title || '',
      comment: comment.trim(),
      photos: Array.isArray(photos) ? photos : [],
      verifiedPurchase: true
    };

    const result = await dataStore.addProductReview(req.params.id, reviewPayload);
    if (!result) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    res.status(201).json({
      success: true,
      message: 'Review and customer photos submitted successfully!',
      data: result.product,
      review: result.review
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/products/:id/reviews/:reviewId/helpful (Upvote helpful review)
router.patch('/:id/reviews/:reviewId/helpful', async (req, res) => {
  try {
    const updated = await dataStore.markReviewHelpful(req.params.id, req.params.reviewId);
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Product or review not found' });
    }
    res.json({ success: true, message: 'Marked as helpful', data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
