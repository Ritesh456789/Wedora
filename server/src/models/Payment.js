const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema(
  {
    transactionRef: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      index: true,
    },
    weddingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wedding',
      required: true,
      index: true,
    },
    coupleUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    paymentType: {
      type: String,
      enum: ['ADVANCE', 'BALANCE', 'FULL'],
      default: 'ADVANCE',
    },
    provider: {
      type: String,
      enum: ['SIMULATED', 'RAZORPAY'],
      default: 'SIMULATED',
    },
    providerOrderId: {
      type: String,
      default: '',
    },
    providerPaymentId: {
      type: String,
      default: '',
    },
    method: {
      type: String,
      enum: ['UPI', 'CARD', 'NETBANKING', 'SIMULATED_GATEWAY'],
      default: 'SIMULATED_GATEWAY',
    },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED'],
      default: 'PENDING',
      index: true,
    },
    verifiedAt: {
      type: Date,
      default: null,
    },
    failureReason: {
      type: String,
      default: '',
    },
  },
  { timestamps: true }
);

paymentSchema.index({ createdAt: -1 });

module.exports = mongoose.model('Payment', paymentSchema);
