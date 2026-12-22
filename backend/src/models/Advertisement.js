const mongoose = require('mongoose');

const advertisementSchema = new mongoose.Schema({
  id: { type: String, unique: true, sparse: true },
  title: { type: String, required: true },
  sub: { type: String, default: '' },
  tag: { type: String, default: '✨ FEATURED PROMOTION' },
  coupon: { type: String, default: '' },
  cta: { type: String, default: 'Explore Catalog' },
  category: { type: String, default: 'all' },
  gradient: { 
    type: String, 
    default: 'linear-gradient(135deg, #1e1b4b 0%, #312e81 40%, #4338ca 100%)' 
  },
  accentColor: { type: String, default: '#f43f5e' },
  image: { type: String, default: '' },
  active: { type: Boolean, default: true },
  sellerId: { type: String, default: null },
  sellerName: { type: String, default: '' },
  status: { 
    type: String, 
    enum: ['PENDING_APPROVAL', 'APPROVED', 'REJECTED'], 
    default: 'APPROVED' 
  },
  displayOrder: { type: Number, default: 0 },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date, default: null },
  startTime: { type: String, default: '00:00' },
  endTime: { type: String, default: '23:59' },
  isFlashDeal: { type: Boolean, default: false },
  dealDiscountText: { type: String, default: '' }
}, {
  timestamps: true
});

module.exports = mongoose.model('Advertisement', advertisementSchema);
