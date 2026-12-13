const mongoose = require('mongoose');
const { VENDOR_CATEGORIES } = require('../utils/constants');

const imageAssetSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    publicId: { type: String, default: '' },
    caption: { type: String, default: '' },
  },
  { _id: true }
);

const vendorSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    businessName: {
      type: String,
      required: [true, 'Business name is required'],
      trim: true,
      maxlength: 100,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Vendor category is required'],
      enum: VENDOR_CATEGORIES,
      index: true,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
      index: true,
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    shortDescription: {
      type: String,
      trim: true,
      maxlength: 220,
      default: '',
    },
    description: {
      type: String,
      required: [true, 'Business description is required'],
      trim: true,
      maxlength: 2500,
    },
    startingPrice: {
      type: Number,
      required: [true, 'Starting price in INR is required'],
      min: [1000, 'Starting price must be at least ₹1,000'],
      index: true,
    },
    maxDailyBookings: {
      type: Number,
      min: [1, 'Vendor must allow at least 1 booking per day'],
      max: [20, 'Max daily bookings cannot exceed 20'],
      default: 1,
    },
    isVerified: {
      type: Boolean,
      default: false,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
      index: true,
    },
    verificationStatus: {
      type: String,
      enum: ['PENDING', 'APPROVED', 'REJECTED'],
      default: 'PENDING',
      index: true,
    },
    verificationNotes: {
      type: String,
      default: '',
    },
    coverImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    portfolioImages: {
      type: [imageAssetSchema],
      default: [],
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
      index: true,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    totalBookings: {
      type: Number,
      default: 0,
      min: 0,
      index: true,
    },
    tags: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

vendorSchema.index({ businessName: 'text', shortDescription: 'text', description: 'text', city: 'text' });
vendorSchema.index({ category: 1, city: 1, startingPrice: 1 });

module.exports = mongoose.model('Vendor', vendorSchema);
