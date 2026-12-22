const mongoose = require('mongoose');

const cartItemSchema = new mongoose.Schema({
  cartItemId: { type: String, required: true },
  productId: { type: String, required: true },
  id: { type: String },
  brand: { type: String, default: '' },
  title: { type: String, required: true },
  thumbnail: { type: String, default: '' },
  price: { type: Number, required: true },
  mrp: { type: Number },
  discountPercent: { type: Number, default: 0 },
  size: { type: String, default: 'Standard' },
  color: { type: String, default: 'Default' },
  quantity: { type: Number, default: 1, min: 1 },
  sellerId: { type: String, default: 'sel_apex' },
  sellerName: { type: String, default: 'Apex Retail' },
  sellerRating: { type: Number, default: 4.8 }
}, { _id: false });

const cartSchema = new mongoose.Schema({
  userKey: { type: String, required: true, unique: true, index: true }, // userId or guestId
  items: [cartItemSchema],
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

module.exports = mongoose.models.Cart || mongoose.model('Cart', cartSchema);
