const mongoose = require('mongoose');

const inventoryTransactionSchema = new mongoose.Schema({
  productId: {
    type: String,
    required: true,
    index: true
  },
  sellerId: {
    type: String,
    required: true,
    index: true
  },
  type: {
    type: String,
    enum: [
      'STOCK_IN',
      'STOCK_OUT',
      'ORDER_RESERVE',
      'ORDER_DEDUCT',
      'CANCEL_RESTOCK',
      'RETURN_RESTOCK',
      'MANUAL_ADJUST'
    ],
    required: true
  },
  qty: {
    type: Number,
    required: true
  },
  beforeStock: {
    type: Number,
    required: true
  },
  afterStock: {
    type: Number,
    required: true
  },
  referenceId: {
    type: String,
    default: null,
    index: true
  },
  referenceType: {
    type: String,
    enum: ['ORDER', 'RETURN', 'MANUAL', 'INITIAL'],
    default: 'MANUAL'
  },
  actorId: {
    type: String,
    default: 'system'
  },
  actorRole: {
    type: String,
    default: 'SYSTEM'
  },
  note: {
    type: String,
    default: ''
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('InventoryTransaction', inventoryTransactionSchema);
