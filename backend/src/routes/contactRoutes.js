const express = require('express');
const router = express.Router();
const { optionalAuth } = require('../middlewares/authMiddleware');

// In-memory support tickets store (can be persisted to MongoDB)
let supportTickets = [
  {
    ticketId: 'TKT-2026-890123',
    name: 'Nexus Customer',
    email: 'customer@nexusmarketplace.in',
    phone: '+91 98765 43210',
    category: 'DELIVERY',
    subject: 'Express Delivery Pincode Verification',
    message: 'Wanted to confirm if same-day delivery is available in Mumbai 400001.',
    priority: 'NORMAL',
    status: 'RESOLVED',
    resolutionNote: 'Yes, Delhivery Express same-day delivery is active for all orders placed before 12 PM in Mumbai.',
    createdAt: new Date(Date.now() - 86400000).toISOString()
  }
];

const faqsData = [
  {
    category: 'Orders & Tracking',
    icon: 'Package',
    questions: [
      { q: 'How do I track my order live?', a: 'Go to "My Orders" from your profile menu and click the "Track Order" button. You will see live courier milestones with AWB tracking number in real-time.' },
      { q: 'Can I cancel my order after placing it?', a: 'Yes! You can self-cancel your order anytime before delivery directly from the Orders portal. The items will be automatically restocked and full refund credited.' },
      { q: 'Why did my order arrive in multiple packages?', a: 'Nexus Marketplace connects verified multi-brand sellers. When you order from different sellers, each seller fulfills their package directly for maximum freshness and speed.' }
    ]
  },
  {
    category: 'Returns & Refunds',
    icon: 'RotateCcw',
    questions: [
      { q: 'What is the return window?', a: 'We offer a hassle-free 14-day return window from the date of delivery. Doorstep reverse pickup is arranged by our logistics partner.' },
      { q: 'When will I receive my refund?', a: 'For prepaid UPI and Card orders, refund is processed instantly upon cancellation or pickup verification (within 2-4 hours to source account).' }
    ]
  },
  {
    category: 'Payments & Gift Cards',
    icon: 'CreditCard',
    questions: [
      { q: 'Which payment methods are accepted?', a: 'We support all major UPI apps (Google Pay, PhonePe, Paytm), Credit & Debit Cards (Visa, Mastercard, RuPay), Nexus Gift Cards & Wallet Credit, and COD.' },
      { q: 'How do I redeem a Gift Card?', a: 'Enter your 16-digit Gift Card number and 6-digit PIN in the Gift Cards portal or during bag checkout to apply instant wallet balance.' }
    ]
  }
];

// GET /api/v1/contact/faqs
router.get('/faqs', (req, res) => {
  res.json({ success: true, data: faqsData });
});

// GET /api/v1/contact/tickets (Customer view tickets)
router.get('/tickets', optionalAuth, (req, res) => {
  let list = supportTickets;
  if (req.user && req.user.email) {
    list = list.filter(t => t.email.toLowerCase() === req.user.email.toLowerCase());
  }
  res.json({ success: true, data: list });
});

// POST /api/v1/contact/ticket (Create support inquiry)
router.post('/ticket', optionalAuth, (req, res) => {
  try {
    const { name, email, phone, category = 'GENERAL', orderNumber, subject, message, priority = 'NORMAL' } = req.body;

    if (!name || !email || !message) {
      return res.status(400).json({ success: false, error: 'Name, email, and message are required' });
    }

    const ticketId = `TKT-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;
    const newTicket = {
      ticketId,
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone ? phone.trim() : (req.user?.phone || ''),
      category,
      orderNumber: orderNumber ? orderNumber.trim() : null,
      subject: subject ? subject.trim() : `Support Request regarding ${category}`,
      message: message.trim(),
      priority,
      status: 'OPEN',
      createdAt: new Date().toISOString()
    };

    supportTickets.unshift(newTicket);

    res.status(201).json({
      success: true,
      message: `Support ticket #${ticketId} registered! Our team will respond to ${email} within 2-4 hours.`,
      data: newTicket
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
