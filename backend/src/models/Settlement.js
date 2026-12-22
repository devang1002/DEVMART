const mongoose = require('mongoose');

const settlementSchema = new mongoose.Schema({
  settlementId: { type: String, required: true, unique: true }, // e.g. SETTLE-2026-001
  sellerId: { type: String, required: true, index: true },
  sellerName: { type: String, required: true },
  periodStart: { type: Date, required: true },
  periodEnd: { type: Date, required: true },
  grossSalesPaise: { type: Number, required: true },
  commissionPaise: { type: Number, required: true },
  taxPaise: { type: Number, default: 0 },
  refundsDeductedPaise: { type: Number, default: 0 },
  netPayablePaise: { type: Number, required: true },
  status: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'TRANSFERRED', 'FAILED'],
    default: 'PENDING'
  },
  bankDetailsSnapshot: {
    accountNumber: { type: String },
    ifsc: { type: String },
    bankName: { type: String },
    holderName: { type: String }
  },
  utrNumber: { type: String, default: '' },
  transferredAt: { type: Date },
  processedBy: { type: String, default: 'SYSTEM' },
  remarks: { type: String, default: '' }
}, {
  timestamps: true
});

module.exports = mongoose.model('Settlement', settlementSchema);
