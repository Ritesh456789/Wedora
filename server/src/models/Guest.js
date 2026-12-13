const mongoose = require('mongoose');
const { RSVP_STATUS } = require('../utils/constants');

const guestSchema = new mongoose.Schema(
  {
    weddingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wedding',
      required: true,
      index: true,
    },
    fullName: {
      type: String,
      required: [true, 'Guest name is required'],
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    group: {
      type: String,
      enum: ['Bride Family', 'Groom Family', 'Friends', 'Colleagues', 'VIP', 'Other'],
      default: 'Friends',
      index: true,
    },
    side: {
      type: String,
      enum: ['Bride', 'Groom', 'Both'],
      default: 'Both',
    },
    rsvpStatus: {
      type: String,
      enum: Object.values(RSVP_STATUS),
      default: RSVP_STATUS.PENDING,
      index: true,
    },
    attendanceConfirmed: {
      type: Boolean,
      default: false,
    },
    plusOnes: {
      type: Number,
      min: 0,
      max: 10,
      default: 0,
    },
    mealPreference: {
      type: String,
      enum: ['Vegetarian', 'Jain', 'Non-Vegetarian', 'Vegan', 'No Preference'],
      default: 'Vegetarian',
    },
    invitedEvents: {
      type: [String],
      default: ['Wedding'],
    },
    rsvpToken: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
  },
  { timestamps: true }
);

guestSchema.index({ weddingId: 1, fullName: 1 });

module.exports = mongoose.model('Guest', guestSchema);
