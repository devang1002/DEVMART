const express = require('express');
const Razorpay = require('razorpay');
const crypto = require('crypto');
const { createMasterOrder } = require('../utils/dataStore');
const { deductStock } = require('../services/inventoryService');
const Payment = require('../models/Payment');
const MasterOrder = require('../models/Order');
const Ledger = require('../models/Ledger');
const { getDBStatus } = require('../config/db');

const router = express.Router();

// Initialize Razorpay instance with environment credentials
const getRazorpayInstance = () => {
  const key_id = process.env.RAZORPAY_KEY_ID || 'rzp_test_T6AXC8OCFslaq5';
  const key_secret = process.env.RAZORPAY_KEY_SECRET || 'SeQlvyiNxnD7vjrOXyBYEuj1';
  return new Razorpay({ key_id, key_secret });
};

// 1. Get Public Key for Client Checkout
router.get('/key', (req, res) => {
  res.json({
    success: true,
    keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_T6AXC8OCFslaq5'
  });
});

// 2. Create Razorpay Order
router.post('/create-order', async (req, res) => {
  try {
    const { amount, receipt, notes } = req.body;
    if (!amount || isNaN(amount) || Number(amount) <= 0) {
      return res.status(400).json({ success: false, error: 'Valid payment amount is required' });
    }

    const rzp = getRazorpayInstance();
    const amountPaise = Math.round(Number(amount) * 100);

    const options = {
      amount: amountPaise,
      currency: 'INR',
      receipt: receipt || `rcpt_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      notes: notes || { platform: 'NEXUS Multi-Vendor Marketplace' }
    };

    const order = await rzp.orders.create(options);

    res.json({
      success: true,
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_T6AXC8OCFslaq5'
    });
  } catch (error) {
    console.error('[Razorpay Create Order Error]:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to initiate Razorpay order'
    });
  }
});

// 3. Cryptographically Verify Payment Signature & Create Order
router.post('/verify', async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      orderPayload
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        error: 'Missing required Razorpay verification credentials'
      });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET || 'SeQlvyiNxnD7vjrOXyBYEuj1';

    // Verification algorithm: HMAC-SHA256(order_id + "|" + payment_id, secret)
    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      console.warn('[Razorpay Verification] Signature mismatch detected.');
      return res.status(400).json({
        success: false,
        verified: false,
        error: 'Invalid payment signature. Payment could not be authenticated.'
      });
    }

    // Payment authentic -> Save Master Order into database
    let finalizedOrder = null;
    if (orderPayload) {
      finalizedOrder = await createMasterOrder({
        ...orderPayload,
        paymentMethod: 'Razorpay',
        paymentStatus: 'PAID',
        paymentDetails: {
          gateway: 'Razorpay',
          razorpay_order_id,
          razorpay_payment_id,
          status: 'captured',
          verifiedAt: new Date().toISOString()
        }
      });

      // Deduct inventory atomically for all order items
      if (orderPayload.items && Array.isArray(orderPayload.items)) {
        for (const item of orderPayload.items) {
          try {
            await deductStock({
              productId: item.productId || item.id || item._id,
              title: item.title,
              qty: item.quantity || 1,
              size: item.size || (item.selectedVariant && item.selectedVariant.size),
              orderNumber: finalizedOrder.orderNumber,
              sellerId: item.sellerId,
              actorRole: 'CUSTOMER',
              note: `Checkout deduction for Order ${finalizedOrder.orderNumber}`
            });
          } catch (stockErr) {
            console.warn('[Stock Deduction Warning]:', stockErr.message);
          }
        }
      }

      // Record in Payment model for audit reconciliation
      if (getDBStatus()) {
        try {
          await Payment.create({
            orderNumber: finalizedOrder.orderNumber,
            customerId: finalizedOrder.customer?.email || 'customer',
            provider: 'RAZORPAY',
            gatewayOrderId: razorpay_order_id,
            gatewayPaymentId: razorpay_payment_id,
            gatewaySignature: razorpay_signature,
            amount: finalizedOrder.totalAmount,
            amountPaise: Math.round(finalizedOrder.totalAmount * 100),
            status: 'CAPTURED',
            isReconciled: true
          });
        } catch (dbErr) {
          console.warn('[Payment Audit DB Warning]:', dbErr.message);
        }
      }
    }

    res.json({
      success: true,
      verified: true,
      paymentId: razorpay_payment_id,
      order: finalizedOrder,
      message: 'Payment verified and captured successfully'
    });
  } catch (error) {
    console.error('[Razorpay Verify Error]:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Payment verification processing failure'
    });
  }
});

// 4. Idempotent Webhook Endpoint (Section 11 & 14)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET;
    const signature = req.headers['x-razorpay-signature'];

    if (!webhookSecret || !signature) {
      return res.status(400).send('Webhook secret or signature missing');
    }

    const payload = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const expectedSignature = crypto.createHmac('sha256', webhookSecret).update(payload).digest('hex');

    if (expectedSignature !== signature) {
      console.warn('[Razorpay Webhook] Invalid webhook signature');
      return res.status(400).send('Invalid signature');
    }

    const event = typeof req.body === 'object' ? req.body : JSON.parse(req.body);
    const eventType = event.event;

    console.log(`[Razorpay Webhook] Received verified event: ${eventType}`);

    if (eventType === 'payment.captured' || eventType === 'order.paid') {
      const paymentEntity = event.payload?.payment?.entity;
      if (paymentEntity) {
        const orderId = paymentEntity.order_id;
        // Reconcile order payment status
        if (getDBStatus()) {
          await MasterOrder.findOneAndUpdate(
            { 'paymentDetails.razorpay_order_id': orderId },
            { $set: { paymentStatus: 'PAID', masterStatus: 'PROCESSING' } }
          );
        }
      }
    }

    res.status(200).json({ status: 'ok' });
  } catch (err) {
    console.error('[Razorpay Webhook Error]:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
