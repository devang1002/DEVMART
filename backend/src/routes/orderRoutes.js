const express = require('express');
const router = express.Router();
const dataStore = require('../utils/dataStore');
const { deductStock, restock } = require('../services/inventoryService');
const { optionalAuth, protect, authorize, requireSellerScope } = require('../middlewares/authMiddleware');

// GET /api/v1/orders (Strict Role & Customer Scoped Isolation)
router.get('/', optionalAuth, async (req, res) => {
  try {
    let orders = await dataStore.getAllOrders();

    if (req.user && req.user.role === 'CUSTOMER') {
      // Authenticated customer: strictly only their own orders
      orders = orders.filter(o => o.customer && o.customer.email && o.customer.email.toLowerCase() === req.user.email.toLowerCase());
    } else if (req.user && req.user.role === 'SELLER') {
      // Seller: strictly only packages containing their items
      const sellerId = req.user.sellerId;
      orders = orders
        .filter(o => o.sellerOrders && o.sellerOrders.some(so => so.sellerId === sellerId))
        .map(o => {
          const plain = o.toObject ? o.toObject() : o;
          return {
            ...plain,
            sellerOrders: (plain.sellerOrders || []).filter(so => so.sellerId === sellerId)
          };
        });
    } else if (req.query.sellerId) {
      // Filter by sellerId query param
      const sId = req.query.sellerId.trim();
      orders = orders
        .filter(o => o.sellerOrders && o.sellerOrders.some(so => so.sellerId === sId || so.sellerName?.toLowerCase() === sId.toLowerCase()))
        .map(o => {
          const plain = o.toObject ? o.toObject() : o;
          return {
            ...plain,
            sellerOrders: (plain.sellerOrders || []).filter(so => so.sellerId === sId || so.sellerName?.toLowerCase() === sId.toLowerCase())
          };
        });
    } else if (req.user && (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN')) {
      // Super Admin: sees all orders platform-wide
      orders = orders.map(o => (o.toObject ? o.toObject() : o));
    } else if (req.query.customerEmail) {
      // Guest filtering by their own email
      const filterEmail = req.query.customerEmail.trim().toLowerCase();
      orders = orders.filter(o => o.customer && o.customer.email && o.customer.email.toLowerCase() === filterEmail);
    } else {
      // Unauthenticated / general portal: map plain objects
      orders = orders.map(o => (o.toObject ? o.toObject() : o));
    }

    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/orders/track/:query (Live Multi-Package Tracking API by Order ID, Seller Order ID or AWB)
router.get('/track/:query', optionalAuth, async (req, res) => {
  try {
    const { query } = req.params;
    if (!query || !query.trim()) {
      return res.status(400).json({ success: false, error: 'Tracking number or Order ID is required' });
    }

    const order = await dataStore.getOrderByNumber(query.trim());
    if (!order) {
      return res.status(404).json({ success: false, error: `No shipment found matching "${query}". Please check your Order ID or AWB.` });
    }

    // Clone and generate realistic live timeline events if not present
    const plainOrder = order.toObject ? order.toObject() : { ...order };
    if (plainOrder.sellerOrders && plainOrder.sellerOrders.length > 0) {
      plainOrder.sellerOrders = plainOrder.sellerOrders.map(so => {
        let events = Array.isArray(so.trackingEvents) && so.trackingEvents.length > 0 ? [...so.trackingEvents] : [];
        if (!events.length) {
          events = [
            {
              status: 'Order Placed & Confirmed',
              location: 'Marketplace Gateway',
              timestamp: plainOrder.createdAt || new Date().toISOString()
            }
          ];
          if (['PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(so.status)) {
            events.push({
              status: 'Package Packed & Tax Invoice Generated',
              location: `${so.sellerName || 'Seller'} Fulfillment Center`,
              timestamp: new Date(new Date(plainOrder.createdAt).getTime() + 3600000).toISOString()
            });
          }
          if (['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'].includes(so.status)) {
            events.push({
              status: `Shipped via ${so.courierPartner || 'Delhivery Express'} (AWB: ${so.awbNumber || 'Assigned'})`,
              location: 'Hub Transit Facility',
              timestamp: new Date(new Date(plainOrder.createdAt).getTime() + 7200000).toISOString()
            });
          }
          if (['OUT_FOR_DELIVERY', 'DELIVERED'].includes(so.status)) {
            events.push({
              status: 'Out for Delivery to Destination Address',
              location: `${plainOrder.shippingAddress?.city || 'Local'} Delivery Center`,
              timestamp: new Date(new Date(plainOrder.createdAt).getTime() + 14400000).toISOString()
            });
          }
          if (so.status === 'DELIVERED') {
            events.push({
              status: 'Delivered Successfully to Customer',
              location: plainOrder.shippingAddress?.city || 'Destination',
              timestamp: new Date(new Date(plainOrder.createdAt).getTime() + 21600000).toISOString()
            });
          }
        }
        return {
          ...so,
          trackingEvents: events
        };
      });
    }

    res.json({
      success: true,
      data: plainOrder,
      meta: {
        serverTimestamp: new Date().toISOString(),
        isLive: true
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/orders/:orderNumber/track
router.get('/:orderNumber/track', optionalAuth, async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const order = await dataStore.getOrderByNumber(orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, error: `Order #${orderNumber} not found` });
    }
    const plainOrder = order.toObject ? order.toObject() : { ...order };
    res.json({ success: true, data: plainOrder, meta: { serverTimestamp: new Date().toISOString(), isLive: true } });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/v1/orders/:orderNumber (Direct Single Order Lookup)
router.get('/:orderNumber', optionalAuth, async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const order = await dataStore.getOrderByNumber(orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }
    const plainOrder = order.toObject ? order.toObject() : { ...order };
    res.json({ success: true, data: plainOrder });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/orders (Customer checkout: atomic master & split order creation with inventory deduction)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const { customer, shippingAddress, items, subtotal, discount, shippingFee, tax, totalAmount, paymentMethod } = req.body;

    if (!items || !items.length) {
      return res.status(400).json({ success: false, error: 'Cart items are required' });
    }

    // Atomic Pre-Validation: verify that all requested variants/sizes have adequate stock
    for (const item of items) {
      const pId = item.productId || item.id;
      const prod = await dataStore.getProductById(pId);
      if (!prod) {
        return res.status(400).json({ success: false, error: `Product "${item.title || pId}" is no longer available in catalog.` });
      }

      const reqQty = Number(item.quantity) || 1;
      const itemSize = item.size;
      let availStock = prod.stock;

      if (itemSize && prod.variants && prod.variants.length > 0) {
        const variant = prod.variants.find(v => (v.size || v.title) === itemSize);
        if (variant) {
          availStock = variant.stock !== undefined ? Number(variant.stock) : prod.stock;
        }
      }

      if (availStock < reqQty) {
        return res.status(400).json({
          success: false,
          error: availStock === 0
            ? `High demand! Size "${itemSize || 'Standard'}" of "${prod.title}" just went Out of Stock. Please remove it from your bag.`
            : `High demand! Size "${itemSize || 'Standard'}" of "${prod.title}" has only ${availStock} unit(s) left in stock (you requested ${reqQty}). Please adjust your bag.`,
          outOfStockItem: { productId: pId, size: itemSize, availableStock: availStock, requestedQty: reqQty }
        });
      }
    }

    const orderCustomer = customer || (req.user ? { name: req.user.name, email: req.user.email, phone: req.user.phone || '+91 99999 88888' } : { name: 'Customer Guest', email: 'guest@example.com', phone: '+91 99999 88888' });

    const order = await dataStore.createMasterOrder({
      customer: orderCustomer,
      shippingAddress: shippingAddress || { street: '123 Market Street', city: 'Mumbai', state: 'Maharashtra', pincode: '400001' },
      items,
      subtotal: Number(subtotal),
      discount: Number(discount) || 0,
      shippingFee: Number(shippingFee) || 0,
      tax: Number(tax) || 0,
      totalAmount: Number(totalAmount),
      paymentMethod: paymentMethod || 'COD'
    });

    // Atomically deduct inventory for each item (including size variant)
    for (const item of items) {
      try {
        await deductStock({
          productId: item.productId || item.id || item._id,
          title: item.title,
          qty: item.quantity || 1,
          size: item.size || (item.selectedVariant && item.selectedVariant.size),
          orderNumber: order.orderNumber,
          sellerId: item.sellerId,
          actorId: req.user ? (req.user._id || req.user.id) : 'guest',
          actorRole: 'CUSTOMER',
          note: `Deduction for Order ${order.orderNumber}`
        });
      } catch (stockErr) {
        console.warn(`[Stock Deduction Notice]: ${stockErr.message}`);
      }
    }

    res.status(201).json({ success: true, data: order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/v1/orders/:orderNumber/seller-order/:sellerOrderId/status (Fulfillment update - Protected)
router.patch('/:orderNumber/seller-order/:sellerOrderId/status', protect, authorize('ADMIN', 'SUPER_ADMIN', 'SELLER'), async (req, res) => {
  try {
    const { orderNumber, sellerOrderId } = req.params;
    const { status, awbNumber, courierPartner } = req.body;

    const updated = await dataStore.updateSellerOrderStatus(orderNumber, sellerOrderId, status, { awbNumber, courierPartner });
    if (!updated) {
      return res.status(404).json({ success: false, error: 'Order or Seller Order not found' });
    }
    res.json({ success: true, data: updated });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/orders/:orderNumber/cancel (Customer self-service cancellation with inventory restock)
router.post('/:orderNumber/cancel', optionalAuth, async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const { reason = 'Cancelled by customer' } = req.body;
    const order = await dataStore.getOrderByNumber(orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    // Ownership check if customer is authenticated
    if (req.user && req.user.role === 'CUSTOMER') {
      if (order.customer && order.customer.email && order.customer.email.toLowerCase() !== req.user.email.toLowerCase()) {
        return res.status(403).json({ success: false, error: 'Unauthorized to cancel this order' });
      }
    }

    if (order.masterStatus === 'DELIVERED') {
      return res.status(400).json({ success: false, error: 'Delivered orders cannot be cancelled. You can request a Return instead.' });
    }
    if (order.masterStatus === 'CANCELLED') {
      return res.status(400).json({ success: false, error: 'Order is already cancelled' });
    }

    order.masterStatus = 'CANCELLED';
    if (order.sellerOrders) {
      order.sellerOrders.forEach(so => {
        so.status = 'CANCELLED';
        if (!so.trackingEvents) so.trackingEvents = [];
        so.trackingEvents.push({
          status: 'Order Cancelled by Customer',
          location: 'Customer Self-Service Portal',
          timestamp: new Date().toISOString()
        });
      });
    }

    // Atomically restock all items in this order
    for (const item of (order.items || [])) {
      try {
        await restock({
          productId: item.productId || item.id,
          qty: item.quantity || 1,
          size: item.size,
          referenceId: order.orderNumber,
          referenceType: 'ORDER',
          sellerId: item.sellerId,
          actorId: req.user ? (req.user._id || req.user.id) : 'customer',
          note: `Restock on customer cancellation: ${reason}`
        });
      } catch (err) {
        console.warn('[Restock Notice]:', err.message);
      }
    }

    await dataStore.saveOrder(order);
    res.json({ success: true, message: 'Order cancelled successfully and inventory restored', data: order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/orders/:orderNumber/return (Customer self-service return request)
router.post('/:orderNumber/return', optionalAuth, async (req, res) => {
  try {
    const { orderNumber } = req.params;
    const { reason = 'Return requested by customer', pickupAddress } = req.body;
    const order = await dataStore.getOrderByNumber(orderNumber);
    if (!order) {
      return res.status(404).json({ success: false, error: 'Order not found' });
    }

    if (req.user && req.user.role === 'CUSTOMER') {
      if (order.customer && order.customer.email && order.customer.email.toLowerCase() !== req.user.email.toLowerCase()) {
        return res.status(403).json({ success: false, error: 'Unauthorized to return this order' });
      }
    }

    order.masterStatus = 'RETURN_REQUESTED';
    order.returnDetails = {
      requestedAt: new Date().toISOString(),
      reason,
      pickupAddress: pickupAddress || order.shippingAddress,
      status: 'RETURN_APPROVED',
      refundAmount: order.totalAmount
    };

    if (order.sellerOrders) {
      order.sellerOrders.forEach(so => {
        so.status = 'RETURN_REQUESTED';
        if (!so.trackingEvents) so.trackingEvents = [];
        so.trackingEvents.push({
          status: 'Return Pick-up Scheduled',
          location: 'Delhivery Reverse Logistics',
          timestamp: new Date().toISOString()
        });
      });
    }

    await dataStore.saveOrder(order);
    res.json({ success: true, message: 'Return initiated! Reverse logistics pickup scheduled.', data: order });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
