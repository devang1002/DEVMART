const mongoose = require('mongoose');

const orderItemSchema = new mongoose.Schema({
  productId: { type: String, default: 'prod' },
  brand: { type: String, default: '' },
  title: { type: String, default: 'Product Item' },
  thumbnail: { type: String, default: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=120' },
  sku: { type: String },
  size: { type: String, default: 'Standard' },
  color: { type: String, default: 'Default' },
  price: { type: Number, default: 0 },
  quantity: { type: Number, default: 1 },
  sellerId: { type: String, default: 'sel_apex' },
  sellerName: { type: String, default: 'Apex Retail' }
});

const sellerOrderSchema = new mongoose.Schema({
  sellerOrderId: { type: String, required: true }, // e.g. ORD-10023-SEL1
  orderNumber: { type: String },
  sellerId: { type: String, required: true },
  sellerName: { type: String, required: true },
  customer: {
    name: { type: String },
    email: { type: String },
    phone: { type: String }
  },
  shippingAddress: {
    street: { type: String },
    city: { type: String },
    state: { type: String },
    pincode: { type: String },
    country: { type: String, default: 'India' }
  },
  paymentMethod: { type: String, default: 'UPI' },
  paymentStatus: { type: String, default: 'PAID' },
  createdAt: { type: Date, default: Date.now },
  items: [orderItemSchema],
  subtotal: { type: Number, required: true },
  commissionRate: { type: Number, default: 10 },
  commissionAmount: { type: Number, default: 0 },
  netSellerPayable: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['ORDER_CONFIRMED', 'PROCESSING', 'PACKED', 'SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'],
    default: 'ORDER_CONFIRMED'
  },
  awbNumber: { type: String },
  courierPartner: { type: String, default: 'Delhivery Express' },
  trackingEvents: [{
    status: { type: String },
    location: { type: String },
    timestamp: { type: Date, default: Date.now }
  }]
});

const masterOrderSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, unique: true }, // e.g. ORD-2026-94812
  customer: {
    name: { type: String, required: true },
    email: { type: String, required: true },
    phone: { type: String, required: true }
  },
  shippingAddress: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, default: 'India' }
  },
  paymentMethod: {
    type: String,
    default: 'UPI'
  },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'PAID', 'FAILED', 'REFUNDED'],
    default: 'PAID'
  },
  totalAmount: { type: Number, default: 0 },
  subtotal: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  shippingFee: { type: Number, default: 0 },
  tax: { type: Number, default: 0 },
  sellerOrders: [sellerOrderSchema],
  masterStatus: {
    type: String,
    enum: ['PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURN_REQUESTED', 'RETURNED'],
    default: 'PROCESSING'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('MasterOrder', masterOrderSchema);
