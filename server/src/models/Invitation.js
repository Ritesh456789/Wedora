const mongoose = require('mongoose');

const invitationSchema = new mongoose.Schema(
  {
    weddingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wedding',
      required: true,
      unique: true,
      index: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    template: {
      type: String,
      enum: ['RoyalIvory', 'BlushFloral', 'HeritageGold'],
      default: 'RoyalIvory',
    },
    headline: {
      type: String,
      trim: true,
      maxlength: 160,
      default: 'Together with their families, invite you to celebrate their wedding',
    },
    story: {
      type: String,
      trim: true,
      maxlength: 2500,
      default: '',
    },
    venueAddress: {
      type: String,
      trim: true,
      default: '',
    },
    googleMapsUrl: {
      type: String,
      trim: true,
      default: '',
    },
    couplePhotos: {
      type: [
        {
          url: { type: String, required: true },
          publicId: { type: String, default: '' },
          caption: { type: String, default: '' },
        },
      ],
      default: [],
    },
    dressCode: {
      type: String,
      trim: true,
      default: 'Festive Indian Ethnic',
    },
    isPublished: {
      type: Boolean,
      default: true,
      index: true,
    },
    allowPublicRsvp: {
      type: Boolean,
      default: true,
    },
    rsvpDeadline: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Invitation', invitationSchema);
