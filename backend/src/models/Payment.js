const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  orderNumber: { type: String, required: true, index: true },
  customerId: { type: String, required: true },
  provider: {
    type: String,
    enum: ['RAZORPAY', 'STRIPE', 'COD', 'WALLET'],
    default: 'RAZORPAY'
  },
  gatewayOrderId: { type: String, index: true },
  gatewayPaymentId: { type: String, index: true },
  gatewaySignature: { type: String },
  amount: { type: Number, required: true }, // in rupees
  amountPaise: { type: Number, required: true }, // integer minor units
  currency: { type: String, default: 'INR' },
  status: {
    type: String,
    enum: ['CREATED', 'AUTHORIZED', 'CAPTURED', 'PAID', 'FAILED', 'REFUNDED'],
    default: 'CREATED'
  },
  errorReason: { type: String, default: '' },
  rawResponse: { type: mongoose.Schema.Types.Mixed },
  isReconciled: { type: Boolean, default: false }
}, {
  timestamps: true
});

module.exports = mongoose.model('Payment', paymentSchema);
