const mongoose = require('mongoose');

const vendorPackageSchema = new mongoose.Schema(
  {
    vendorId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Package title is required'],
      trim: true,
      maxlength: 100,
    },
    description: {
      type: String,
      required: [true, 'Package description is required'],
      trim: true,
      maxlength: 1000,
    },
    price: {
      type: Number,
      required: [true, 'Package price is required'],
      min: [500, 'Package price must be at least ₹500'],
    },
    deliverables: {
      type: [String],
      default: [],
    },
    durationHours: {
      type: Number,
      min: 1,
      max: 240,
      default: 8,
    },
    isPopular: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

vendorPackageSchema.index({ vendorId: 1, isActive: 1 });

module.exports = mongoose.model('VendorPackage', vendorPackageSchema);
