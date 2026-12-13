const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    coupleUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    title: {
      type: String,
      trim: true,
      maxlength: 120,
      default: '',
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
      maxlength: 1500,
    },
    isVerifiedBooking: {
      type: Boolean,
      default: true,
    },
    vendorResponse: {
      message: { type: String, trim: true, maxlength: 1000, default: '' },
      respondedAt: { type: Date, default: null },
    },
    isReported: {
      type: Boolean,
      default: false,
      index: true,
    },
    reportReason: {
      type: String,
      trim: true,
      default: '',
    },
    moderationStatus: {
      type: String,
      enum: ['APPROVED', 'FLAGGED', 'HIDDEN'],
      default: 'APPROVED',
      index: true,
    },
  },
  { timestamps: true }
);

reviewSchema.index({ vendorId: 1, moderationStatus: 1, createdAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);
