require('dotenv').config();
const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const { connectDB, getDBStatus } = require('./config/db');
const { hydrateCacheFromDatabase } = require('./utils/dataStore');

const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const adminRoutes = require('./routes/adminRoutes');
const authRoutes = require('./routes/authRoutes');
const sellerRoutes = require('./routes/sellerRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const marketingRoutes = require('./routes/marketingRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const checkoutRoutes = require('./routes/checkoutRoutes');
const cartRoutes = require('./routes/cartRoutes');
const wishlistRoutes = require('./routes/wishlistRoutes');
const contactRoutes = require('./routes/contactRoutes');
const giftCardRoutes = require('./routes/giftCardRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 5005;

// Serve uploaded media (videos & images) statically
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Middlewares - Fully Permissive CORS supporting X-Guest-Id, Authorization, and Preflight
app.use(cors((req, callback) => {
  const reqHeaders = req.headers['access-control-request-headers'];
  const baseHeaders = [
    'Content-Type',
    'Authorization',
    'Idempotency-Key',
    'x-guest-id',
    'X-Guest-Id',
    'guest-id',
    'x-requested-with',
    'X-Requested-With',
    'Accept',
    'Origin',
    'Range'
  ];
  const allowedHeaders = reqHeaders 
    ? Array.from(new Set([...baseHeaders, ...reqHeaders.split(',').map(h => h.trim())]))
    : baseHeaders;

  callback(null, {
    origin: '*',
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
    allowedHeaders,
    exposedHeaders: ['x-guest-id', 'X-Guest-Id', 'Content-Range', 'X-Content-Range']
  });
}));

// Capture raw body for webhook verification if requested
app.use(express.json({
  limit: '50mb',
  verify: (req, res, buf) => {
    if (req.originalUrl.includes('/webhook')) {
      req.rawBody = buf.toString();
    }
  }
}));
app.use(express.urlencoded({ limit: '50mb', extended: true }));
app.use(morgan('dev'));

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    version: 'v1.0.0',
    timestamp: new Date().toISOString(),
    database: getDBStatus() ? 'MongoDB Connected' : 'Resilient In-Memory Mode Active'
  });
});
app.get('/api/v1/health', (req, res) => {
  res.json({
    status: 'online',
    version: 'v1.0.0',
    timestamp: new Date().toISOString(),
    database: getDBStatus() ? 'MongoDB Connected' : 'Resilient In-Memory Mode Active'
  });
});

// Mount Versioned Routes (/api/v1)
app.use('/api/v1/products', productRoutes);
app.use('/api/v1/orders', orderRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/sellers', sellerRoutes);
app.use('/api/v1/payment', paymentRoutes);
app.use('/api/v1/checkout', checkoutRoutes);
app.use('/api/v1/marketing', marketingRoutes);
app.use('/api/v1/categories', categoryRoutes);
app.use('/api/v1/cart', cartRoutes);
app.use('/api/v1/wishlist', wishlistRoutes);
app.use('/api/v1/contact', contactRoutes);
app.use('/api/v1/giftcards', giftCardRoutes);
app.use('/api/v1/upload', uploadRoutes);

// Mount Legacy /api Routes for backwards compatibility
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/sellers', sellerRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/giftcards', giftCardRoutes);
app.use('/api/upload', uploadRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, error: `Route ${req.originalUrl} not found` });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('[Server Error]:', err.stack);
  res.status(500).json({ success: false, error: err.message || 'Internal Server Error' });
});

// Start Server & Connect Database
const startServer = async () => {
  app.listen(PORT, async () => {
    console.log(`=================================================`);
    console.log(`🚀 Multi-Vendor E-Commerce Backend Server Online`);
    console.log(`📡 URL: http://localhost:${PORT}`);
    console.log(`📡 API Version: /api/v1/ (and /api/ compatibility)`);
    console.log(`=================================================`);

    try {
      await connectDB();
      await hydrateCacheFromDatabase();
      try {
        const Cart = require('./models/Cart');
        const Wishlist = require('./models/Wishlist');
        await Cart.deleteMany({ userKey: 'guest_default' });
        await Wishlist.deleteMany({ userKey: 'guest_default' });
      } catch (cleanErr) {}
      console.log(`💾 Database: ${getDBStatus() ? 'MongoDB (Active)' : 'Memory Store (Resilient)'}`);
    } catch (e) {
      console.warn('[DB Init Error]:', e.message);
    }
  });
};

startServer();
