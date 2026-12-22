const mongoose = require('mongoose');

const variantSchema = new mongoose.Schema({
  sku: { type: String, required: true },
  title: { type: String, required: true },
  size: { type: String },
  color: { type: String },
  price: { type: Number, required: true },
  mrp: { type: Number, required: true },
  stock: { type: Number, default: 10, min: 0 }
});

const reviewSchema = new mongoose.Schema({
  userId: { type: String, default: 'cust_anon' },
  userName: { type: String, required: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, default: '' },
  comment: { type: String, required: true },
  photos: [{ type: String }],
  verifiedPurchase: { type: Boolean, default: true },
  helpfulCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

const productSchema = new mongoose.Schema({
  id: { type: String },
  title: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  sku: { type: String, default: '' },
  brand: { type: String, required: true },
  category: { type: String, required: true },
  subCategory: { type: String },
  sellerId: { type: String, required: true, default: 'sel_apex', index: true },
  sellerName: { type: String, required: true, default: 'Apex Retail Store' },
  sellerRating: { type: Number, default: 4.8 },
  price: { type: Number, required: true, min: 0 },
  mrp: { type: Number, required: true, min: 0 },
  discountPercent: { type: Number, default: 0 },
  taxRate: { type: Number, default: 18 }, // GST rate percentage
  hsnCode: { type: String, default: '' },
  stock: { type: Number, required: true, default: 15, min: 0 },
  lowStockThreshold: { type: Number, default: 5 },
  status: {
    type: String,
    enum: ['DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'ACTIVE', 'INACTIVE', 'OUT_OF_STOCK'],
    default: 'ACTIVE',
    index: true
  },
  rejectionReason: { type: String, default: '' },
  images: [{ type: String }],
  thumbnail: { type: String, required: true },
  video: { type: String, default: '' },
  videoUrl: { type: String, default: '' },
  videos: [{ type: String }],
  description: { type: String, required: true },
  shortDescription: { type: String, default: '' },
  features: [{ type: String }],
  attributes: [{
    key: { type: String },
    value: { type: String }
  }],
  fabric: { type: String, default: '' },
  fit: { type: String, default: '' },
  pattern: { type: String, default: '' },
  washCare: { type: String, default: '' },
  countryOfOrigin: { type: String, default: 'India' },
  warranty: { type: String, default: '' },
  specs: { type: mongoose.Schema.Types.Mixed, default: {} },
  colors: [{ type: String }],
  color: { type: String, default: '' },
  sizes: [{ type: String }],
  variants: [variantSchema],
  rating: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  reviews: [reviewSchema],
  isDealOfDay: { type: Boolean, default: false },
  isFeatured: { type: Boolean, default: false },
  isBestSeller: { type: Boolean, default: false },
  isNewArrival: { type: Boolean, default: true },
  newArrivalDuration: { type: String, default: '30_days' },
  newArrivalExpiresAt: { type: Date },
  tags: [{ type: String }],
  deliveryDays: { type: Number, default: 2 },
  freeDelivery: { type: Boolean, default: true }
}, {
  timestamps: true
});

productSchema.index({ title: 'text', brand: 'text', category: 'text', description: 'text' });

module.exports = mongoose.model('Product', productSchema);
