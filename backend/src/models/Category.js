const mongoose = require('mongoose');

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  description: { type: String, default: '' },
  parentCategory: { type: mongoose.Schema.Types.ObjectId, ref: 'Category', default: null },
  level: { type: Number, default: 0 }, // 0 = Root, 1 = Subcategory, 2 = Leaf
  icon: { type: String, default: 'Tag' },
  image: { type: String, default: '' },
  banner: { type: String, default: '' },
  commissionRate: { type: Number, default: 10 }, // default commission % for this category
  displayOrder: { type: Number, default: 0 },
  featured: { type: Boolean, default: false },
  isActive: { type: Boolean, default: true }
}, {
  timestamps: true
});

module.exports = mongoose.model('Category', categorySchema);
