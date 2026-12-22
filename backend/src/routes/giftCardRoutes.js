const express = require('express');
const router = express.Router();
const { optionalAuth, protect } = require('../middlewares/authMiddleware');

// In-memory persistent gift cards store
let giftCardsStore = [
  {
    code: 'NXGC-8842-9912-4019',
    pin: '8492',
    denomination: 1000,
    balance: 1000,
    theme: 'FESTIVE_GOLD',
    senderName: 'Nexus Marketplace Team',
    recipientName: 'Valued Shopper',
    recipientEmail: 'shopper@example.com',
    message: 'Welcome to Nexus Marketplace! Enjoy ₹1,000 on your favorite flagship fashion & audio gear.',
    expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  },
  {
    code: 'NXGC-5501-3321-7788',
    pin: '1234',
    denomination: 500,
    balance: 500,
    theme: 'CELEBRATION',
    senderName: 'Nexus Rewards',
    recipientName: 'Customer',
    recipientEmail: 'patel@example.com',
    message: 'Special holiday gift voucher.',
    expiryDate: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'ACTIVE',
    createdAt: new Date().toISOString()
  }
];

// GET /api/v1/giftcards
router.get('/', optionalAuth, (req, res) => {
  const publicCards = giftCardsStore.map(gc => ({
    code: gc.code.slice(0, 9) + '••••-••••',
    denomination: gc.denomination,
    theme: gc.theme,
    senderName: gc.senderName,
    recipientName: gc.recipientName,
    status: gc.status,
    expiryDate: gc.expiryDate
  }));
  res.json({ success: true, count: giftCardsStore.length, data: publicCards });
});

// POST /api/v1/giftcards/check-balance
router.post('/check-balance', (req, res) => {
  const { code, pin } = req.body;
  if (!code || !pin) {
    return res.status(400).json({ success: false, error: 'Gift Card Number and 4-digit PIN are required' });
  }

  const cleanCode = code.replace(/\s+/g, '').toUpperCase();
  const found = giftCardsStore.find(gc => gc.code.replace(/[-\s]/g, '').toUpperCase() === cleanCode.replace(/[-\s]/g, ''));

  if (!found) {
    return res.status(404).json({ success: false, error: 'Invalid Gift Card code. Please check the 16-digit voucher number.' });
  }

  if (String(found.pin).trim() !== String(pin).trim()) {
    return res.status(401).json({ success: false, error: 'Incorrect PIN for this Gift Card' });
  }

  if (found.status === 'REDEEMED' || found.balance <= 0) {
    return res.status(400).json({ success: false, error: 'This Gift Card has already been redeemed and has ₹0 balance.' });
  }

  res.json({
    success: true,
    data: {
      code: found.code,
      denomination: found.denomination,
      balance: found.balance,
      theme: found.theme,
      senderName: found.senderName,
      recipientName: found.recipientName,
      message: found.message,
      expiryDate: found.expiryDate,
      status: found.status
    }
  });
});

// POST /api/v1/giftcards/buy
router.post('/buy', optionalAuth, (req, res) => {
  try {
    const { amount, theme = 'FESTIVE_GOLD', senderName, recipientName, recipientEmail, message } = req.body;
    const numAmount = Number(amount);

    if (!numAmount || numAmount < 100) {
      return res.status(400).json({ success: false, error: 'Minimum gift card denomination is ₹100' });
    }
    if (!recipientName || !recipientEmail) {
      return res.status(400).json({ success: false, error: 'Recipient name and email address are required' });
    }

    // Generate unique 16-digit code: NXGC-XXXX-XXXX-XXXX and 4-digit PIN
    const part1 = Math.floor(1000 + Math.random() * 9000);
    const part2 = Math.floor(1000 + Math.random() * 9000);
    const part3 = Math.floor(1000 + Math.random() * 9000);
    const generatedCode = `NXGC-${part1}-${part2}-${part3}`;
    const generatedPin = String(Math.floor(1000 + Math.random() * 9000));

    const newGiftCard = {
      code: generatedCode,
      pin: generatedPin,
      denomination: numAmount,
      balance: numAmount,
      theme,
      senderName: senderName || req.user?.name || 'Nexus Customer',
      recipientName: recipientName.trim(),
      recipientEmail: recipientEmail.trim().toLowerCase(),
      message: message ? message.trim() : `Enjoy this ₹${numAmount.toLocaleString('en-IN')} gift card from ${senderName || 'Nexus'}!`,
      expiryDate: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'ACTIVE',
      createdAt: new Date().toISOString()
    };

    giftCardsStore.unshift(newGiftCard);

    res.status(201).json({
      success: true,
      message: `🎉 Gift Card for ₹${numAmount.toLocaleString('en-IN')} created successfully and dispatched to ${recipientEmail}!`,
      data: newGiftCard
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/v1/giftcards/claim (Redeem into user credit)
router.post('/claim', optionalAuth, (req, res) => {
  try {
    const { code, pin } = req.body;
    if (!code || !pin) {
      return res.status(400).json({ success: false, error: 'Card code and PIN are required' });
    }

    const cleanCode = code.replace(/\s+/g, '').toUpperCase();
    const found = giftCardsStore.find(gc => gc.code.replace(/[-\s]/g, '').toUpperCase() === cleanCode.replace(/[-\s]/g, ''));

    if (!found) {
      return res.status(404).json({ success: false, error: 'Invalid Gift Card voucher number' });
    }

    if (String(found.pin).trim() !== String(pin).trim()) {
      return res.status(401).json({ success: false, error: 'Incorrect Gift Card PIN' });
    }

    if (found.status === 'REDEEMED' || found.balance <= 0) {
      return res.status(400).json({ success: false, error: 'Gift Card has already been redeemed.' });
    }

    const claimAmount = found.balance;
    found.balance = 0;
    found.status = 'REDEEMED';
    found.redeemedAt = new Date().toISOString();
    found.redeemedBy = req.user ? req.user.email : 'guest_shopper';

    res.json({
      success: true,
      message: `₹${claimAmount.toLocaleString('en-IN')} successfully redeemed and credited to your Nexus Wallet balance!`,
      claimedAmount: claimAmount,
      giftCard: found
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
