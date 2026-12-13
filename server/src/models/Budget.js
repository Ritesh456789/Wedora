const mongoose = require('mongoose');
const { BUDGET_CATEGORIES } = require('../utils/constants');

const allocationSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: BUDGET_CATEGORIES,
      required: true,
    },
    allocatedAmount: {
      type: Number,
      min: 0,
      default: 0,
    },
  },
  { _id: false }
);

const budgetSchema = new mongoose.Schema(
  {
    weddingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wedding',
      required: true,
      unique: true,
      index: true,
    },
    totalBudget: {
      type: Number,
      required: true,
      min: 0,
      default: 1500000,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    categoryAllocations: {
      type: [allocationSchema],
      default: () =>
        BUDGET_CATEGORIES.map((category) => ({
          category,
          allocatedAmount: 0,
        })),
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Budget', budgetSchema);
