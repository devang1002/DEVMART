const mongoose = require('mongoose');

const wishlistSchema = new mongoose.Schema({
  userKey: { type: String, required: true, unique: true, index: true }, // 'user_<id>' or 'guest_<id>'
  productIds: [{ type: String }],
  updatedAt: { type: Date, default: Date.now }
}, {
  timestamps: true
});

module.exports = mongoose.models.Wishlist || mongoose.model('Wishlist', wishlistSchema);
