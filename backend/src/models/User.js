const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide full name'],
    trim: true,
    maxlength: 100
  },
  email: {
    type: String,
    required: [true, 'Please provide email address'],
    unique: true,
    lowercase: true,
    trim: true,
    match: [/\S+@\S+\.\S+/, 'Please provide a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Please provide mobile number'],
    trim: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    default: 'Male'
  },
  dob: {
    type: String,
    default: ''
  },
  alternatePhone: {
    type: String,
    default: '',
    trim: true
  },
  city: {
    type: String,
    default: '',
    trim: true
  },
  password: {
    type: String,
    required: [true, 'Please provide password'],
    minlength: 6,
    select: false
  },
  role: {
    type: String,
    enum: ['SUPER_ADMIN', 'ADMIN', 'CATALOG_ADMIN', 'FINANCE_ADMIN', 'SELLER', 'CUSTOMER'],
    default: 'CUSTOMER'
  },
  sellerId: {
    type: String,
    ref: 'Seller',
    default: null
  },
  status: {
    type: String,
    enum: ['ACTIVE', 'PENDING_VERIFICATION', 'SUSPENDED', 'INACTIVE'],
    default: 'ACTIVE'
  },
  avatar: {
    type: String,
    default: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150'
  },
  addresses: [{
    label: { type: String, default: 'Home' },
    isDefault: { type: Boolean, default: false },
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    country: { type: String, default: 'India' }
  }],
  savedCards: [{
    id: { type: String },
    cardholderName: { type: String },
    cardNumberMasked: { type: String },
    last4: { type: String },
    cardType: { type: String, default: 'Visa' },
    bankName: { type: String, default: 'HDFC Bank' },
    expiryMonth: { type: String },
    expiryYear: { type: String },
    isDefault: { type: Boolean, default: false },
    createdAt: { type: Date, default: Date.now }
  }],
  savedUpi: [{
    id: { type: String },
    upiId: { type: String, required: true },
    provider: { type: String, default: 'UPI' },
    isDefault: { type: Boolean, default: false },
    isVerified: { type: Boolean, default: true },
    createdAt: { type: Date, default: Date.now }
  }],
  refreshTokens: [{
    token: { type: String },
    expiresAt: { type: Date },
    createdAt: { type: Date, default: Date.now }
  }],
  lastLogin: {
    type: Date
  }
}, {
  timestamps: true
});

// Pre-save hook: Hash password before saving
userSchema.pre('save', async function () {
  if (!this.isModified('password')) return;
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return bcrypt.compare(candidatePassword, this.password);
};

// Clean object representation
userSchema.methods.toJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  delete obj.refreshTokens;
  return obj;
};

module.exports = mongoose.model('User', userSchema);
