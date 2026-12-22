const mongoose = require('mongoose');

const ledgerSchema = new mongoose.Schema({
  sellerId: { type: String, required: true, index: true },
  orderNumber: { type: String, required: true, index: true },
  sellerOrderId: { type: String, required: true },
  type: {
    type: String,
    enum: ['SALE_CREDIT', 'COMMISSION_DEBIT', 'TAX_DEBIT', 'SHIPPING_CREDIT', 'REFUND_DEBIT', 'PAYOUT_DEBIT', 'ADJUSTMENT'],
    required: true
  },
  amountPaise: { type: Number, required: true }, // positive or negative
  balanceAfterPaise: { type: Number, default: 0 },
  description: { type: String, required: true },
  referenceId: { type: String }, // payment id, settlement id, or refund id
  status: {
    type: String,
    enum: ['PENDING', 'SETTLED', 'HELD', 'CANCELLED'],
    default: 'PENDING'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Ledger', ledgerSchema);
