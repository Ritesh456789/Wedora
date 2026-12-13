const mongoose = require('mongoose');
const { EVENT_TYPES } = require('../utils/constants');

const eventSchema = new mongoose.Schema(
  {
    weddingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wedding',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Event title is required'],
      trim: true,
      maxlength: 100,
    },
    eventType: {
      type: String,
      enum: EVENT_TYPES,
      default: 'Wedding',
    },
    date: {
      type: Date,
      required: [true, 'Event date is required'],
      index: true,
    },
    startTime: {
      type: String,
      trim: true,
      default: '18:00',
    },
    endTime: {
      type: String,
      trim: true,
      default: '23:00',
    },
    location: {
      type: String,
      trim: true,
      default: '',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    dressCode: {
      type: String,
      trim: true,
      default: '',
    },
    linkedVendors: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Vendor',
      },
    ],
    isPublicOnInvite: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

eventSchema.index({ weddingId: 1, date: 1 });

module.exports = mongoose.model('Event', eventSchema);
