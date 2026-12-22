const mongoose = require('mongoose');

const couponSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  code: {
    type: String,
    required: true,
    unique: true,
    uppercase: true,
    trim: true
  },
  title: { type: String, default: '' },
  description: { type: String, default: '' },
  type: {
    type: String,
    enum: ['PERCENTAGE', 'PERCENT', 'FIXED', 'FLAT'],
    default: 'FLAT'
  },
  value: {
    type: Number,
    required: true,
    min: 0
  },
  minOrder: {
    type: Number,
    default: 0
  },
  minCartValue: {
    type: Number,
    default: 0
  },
  maxDiscount: {
    type: Number,
    default: null
  },
  fundedBy: {
    type: String,
    enum: ['ADMIN', 'SELLER'],
    default: 'ADMIN'
  },
  sellerId: {
    type: String,
    default: null,
    index: true
  },
  sellerName: {
    type: String,
    default: 'Platform Wide'
  },
  startDate: {
    type: Date,
    default: Date.now
  },
  endDate: {
    type: Date,
    default: () => new Date('2026-12-31')
  },
  expiry: {
    type: String,
    default: '2026-12-31'
  },
  usageLimit: {
    type: Number,
    default: 1000
  },
  usedCount: {
    type: Number,
    default: 0
  },
  usageCount: {
    type: Number,
    default: 0
  },
  perCustomerLimit: {
    type: Number,
    default: 1
  },
  firstOrderOnly: {
    type: Boolean,
    default: false
  },
  applicableCategories: [{ type: String }],
  applicableProducts: [{ type: String }],
  active: {
    type: Boolean,
    default: true
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Coupon', couponSchema);
