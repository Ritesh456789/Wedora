const mongoose = require('mongoose');

const weddingSchema = new mongoose.Schema(
  {
    uniqueCode: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    coupleUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    partnerOneName: {
      type: String,
      required: [true, 'Partner 1 name is required'],
      trim: true,
      maxlength: 60,
    },
    partnerTwoName: {
      type: String,
      required: [true, 'Partner 2 name is required'],
      trim: true,
      maxlength: 60,
    },
    weddingDate: {
      type: Date,
      required: [true, 'Wedding date is required'],
      index: true,
    },
    city: {
      type: String,
      required: [true, 'Wedding city is required'],
      trim: true,
      index: true,
    },
    venueName: {
      type: String,
      trim: true,
      default: '',
    },
    estimatedGuests: {
      type: Number,
      min: [1, 'Estimated guests must be at least 1'],
      max: [50000, 'Estimated guests cannot exceed 50,000'],
      default: 200,
    },
    totalBudget: {
      type: Number,
      min: [0, 'Budget cannot be negative'],
      default: 1500000,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1200,
      default: '',
    },
    coverImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    theme: {
      type: String,
      trim: true,
      default: 'Royal Heritage Ivory',
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Wedding', weddingSchema);
