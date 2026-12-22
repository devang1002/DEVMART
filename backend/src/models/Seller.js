const mongoose = require('mongoose');

const sellerSchema = new mongoose.Schema({
  sellerId: { type: String, required: true, unique: true }, // e.g. sel_apex
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  businessName: { type: String, required: true, trim: true },
  tradeName: { type: String, trim: true },
  ownerName: { type: String, default: '', trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  phone: { type: String, required: true, trim: true },
  address: {
    street: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: '' },
    pincode: { type: String, default: '' },
    country: { type: String, default: 'India' }
  },
  gstin: { type: String, default: '' },
  pan: { type: String, default: '' },
  rating: { type: Number, default: 4.8 },
  commissionRate: { type: Number, default: 10 }, // percentage
  commissionCycle: {
    type: String,
    enum: ['MONTHLY', 'QUARTERLY', 'YEARLY'],
    default: 'QUARTERLY' // 3 Months cycle default
  },
  settlementCycle: {
    type: String,
    enum: ['MONTHLY', 'QUARTERLY', 'YEARLY'],
    default: 'QUARTERLY'
  },
  cycleMonths: { type: Number, default: 3 }, // 1 = Monthly, 3 = Quarterly, 12 = Yearly
  lastSettlementDate: { type: Date },
  nextSettlementDate: { type: Date },
  settlementHistory: [{
    settlementId: { type: String, required: true },
    periodLabel: { type: String }, // e.g. "Q3 2026 (Jul 01 - Sep 30)"
    periodType: { type: String, default: 'QUARTERLY' },
    periodStart: { type: Date },
    periodEnd: { type: Date },
    grossSales: { type: Number, default: 0 },
    commissionRate: { type: Number, default: 10 },
    commissionCut: { type: Number, default: 0 },
    netPayout: { type: Number, default: 0 },
    status: { type: String, enum: ['PENDING', 'PROCESSING', 'TRANSFERRED'], default: 'TRANSFERRED' },
    utrNumber: { type: String },
    transferredAt: { type: Date, default: Date.now },
    notes: { type: String }
  }],
  status: {
    type: String,
    enum: ['INVITED', 'PENDING', 'ACTIVE', 'APPROVED', 'VERIFIED', 'REJECTED', 'SUSPENDED', 'INACTIVE'],
    default: 'ACTIVE'
  },
  plan: {
    type: String,
    enum: ['FREE', 'GROWTH', 'ENTERPRISE'],
    default: 'FREE'
  },
  inviteToken: { type: String },
  inviteExpires: { type: Date },
  suspensionReason: { type: String, default: '' },
  bankDetails: {
    accountNumber: { type: String, default: '' },
    ifsc: { type: String, default: '' },
    bankName: { type: String, default: '' },
    holderName: { type: String, default: '' }
  },
  kycDocuments: [{
    docType: { type: String }, // GST, PAN, CHEQUE, ADDRESS_PROOF
    fileUrl: { type: String },
    verified: { type: Boolean, default: false },
    uploadedAt: { type: Date, default: Date.now }
  }],
  totalSales: { type: Number, default: 0 },
  totalCommissionPaid: { type: Number, default: 0 },
  pendingSettlement: { type: Number, default: 0 }
}, {
  timestamps: true
});

module.exports = mongoose.model('Seller', sellerSchema);
