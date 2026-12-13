const mongoose = require('mongoose');

const vendorAvailabilitySchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    dateKey: {
      type: String,
      required: [true, 'Date key (YYYY-MM-DD) is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'dateKey must be YYYY-MM-DD'],
    },
    isBlocked: {
      type: Boolean,
      default: false,
    },
    maxBookingsOverride: {
      type: Number,
      min: 1,
      max: 20,
      default: null,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 200,
      default: '',
    },
  },
  { timestamps: true }
);

vendorAvailabilitySchema.index({ vendorId: 1, dateKey: 1 }, { unique: true });

module.exports = mongoose.model('VendorAvailability', vendorAvailabilitySchema);
