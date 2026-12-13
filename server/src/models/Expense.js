const mongoose = require('mongoose');
const { BUDGET_CATEGORIES } = require('../utils/constants');

const expenseSchema = new mongoose.Schema(
  {
    weddingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wedding',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Expense title is required'],
      trim: true,
      maxlength: 120,
    },
    category: {
      type: String,
      enum: BUDGET_CATEGORIES,
      required: true,
      index: true,
    },
    estimatedAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    paidAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    pendingAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
    expenseDate: {
      type: Date,
      default: Date.now,
    },
    paymentMethod: {
      type: String,
      enum: ['UPI', 'Bank Transfer', 'Card', 'Cash', 'Cheque', 'Other'],
      default: 'UPI',
    },
    vendorName: {
      type: String,
      trim: true,
      default: '',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

expenseSchema.index({ weddingId: 1, category: 1 });

module.exports = mongoose.model('Expense', expenseSchema);
