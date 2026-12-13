const express = require('express');
const { z } = require('zod');
const Invitation = require('../models/Invitation');
const Wedding = require('../models/Wedding');
const Event = require('../models/Event');
const Guest = require('../models/Guest');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { uploadImage, uploadBufferToStorage, deleteFromStorage } = require('../middleware/uploadMiddleware');
const { createNotification } = require('../services/notificationService');
const { generateRandomToken } = require('../utils/tokenUtils');
const { ROLES, RSVP_STATUS } = require('../utils/constants');

const router = express.Router();

const updateInviteSchema = z.object({
  template: z.enum(['RoyalIvory', 'BlushFloral', 'HeritageGold']).optional(),
  headline: z.string().trim().max(160).optional(),
  story: z.string().trim().max(2500).optional(),
  venueAddress: z.string().trim().max(250).optional(),
  googleMapsUrl: z.string().trim().max(400).optional(),
  dressCode: z.string().trim().max(120).optional(),
  isPublished: z.boolean().optional(),
  allowPublicRsvp: z.boolean().optional(),
  rsvpDeadline: z.coerce.date().nullable().optional(),
});

const publicRsvpSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().optional().or(z.literal('')).default(''),
  phone: z.string().trim().max(20).optional().default(''),
  rsvpStatus: z.enum([RSVP_STATUS.ACCEPTED, RSVP_STATUS.DECLINED]),
  plusOnes: z.coerce.number().int().min(0).max(10).default(0),
  mealPreference: z
    .enum(['Vegetarian', 'Jain', 'Non-Vegetarian', 'Vegan', 'No Preference'])
    .default('Vegetarian'),
  notes: z.string().trim().max(300).optional().default(''),
});

// Authenticated couple endpoints
router.get(
  '/me',
  protect,
  authorize(ROLES.COUPLE),
  asyncHandler(async (req, res) => {
    const wedding = await Wedding.findOne({ coupleUserId: req.user._id });
    if (!wedding) throw new ApiError(404, 'Create your wedding profile first');

    let invitation = await Invitation.findOne({ weddingId: wedding._id });
    if (!invitation) {
      invitation = await Invitation.create({
        weddingId: wedding._id,
        slug: wedding.slug,
        venueAddress: [wedding.venueName, wedding.city].filter(Boolean).join(', '),
      });
    }

    res.status(200).json(new ApiResponse(200, { invitation, wedding }));
  })
);

router.put(
  '/me',
  protect,
  authorize(ROLES.COUPLE),
  validate(updateInviteSchema),
  asyncHandler(async (req, res) => {
    const wedding = await Wedding.findOne({ coupleUserId: req.user._id });
    if (!wedding) throw new ApiError(404, 'Create your wedding profile first');

    const invitation = await Invitation.findOneAndUpdate(
      { weddingId: wedding._id },
      req.body,
      { upsert: true, new: true, runValidators: true }
    );
    res.status(200).json(new ApiResponse(200, { invitation }, 'Invitation updated'));
  })
);

router.post(
  '/me/photos',
  protect,
  authorize(ROLES.COUPLE),
  uploadImage.single('image'),
  asyncHandler(async (req, res) => {
    const wedding = await Wedding.findOne({ coupleUserId: req.user._id });
    if (!wedding) throw new ApiError(404, 'Create your wedding profile first');

    const invitation = await Invitation.findOne({ weddingId: wedding._id });
    if (!invitation) throw new ApiError(404, 'Invitation not found');
    if (invitation.couplePhotos.length >= 8) {
      throw new ApiError(400, 'Maximum 8 couple photos allowed on invitation');
    }

    const uploaded = await uploadBufferToStorage(req.file, 'wedora/invitations');
    invitation.couplePhotos.push({ ...uploaded, caption: req.body.caption || '' });
    await invitation.save();
    res.status(201).json(new ApiResponse(201, { couplePhotos: invitation.couplePhotos }, 'Photo added'));
  })
);

router.delete(
  '/me/photos/:photoId',
  protect,
  authorize(ROLES.COUPLE),
  asyncHandler(async (req, res) => {
    const wedding = await Wedding.findOne({ coupleUserId: req.user._id });
    if (!wedding) throw new ApiError(404, 'Wedding not found');
    const invitation = await Invitation.findOne({ weddingId: wedding._id });
    if (!invitation) throw new ApiError(404, 'Invitation not found');

    const photo = invitation.couplePhotos.id(req.params.photoId);
    if (!photo) throw new ApiError(404, 'Photo not found');
    await deleteFromStorage(photo.publicId);
    photo.deleteOne();
    await invitation.save();
    res.status(200).json(new ApiResponse(200, { couplePhotos: invitation.couplePhotos }, 'Photo removed'));
  })
);

// Public invitation page (never exposes private guest list!)
router.get(
  '/public/:slug',
  asyncHandler(async (req, res) => {
    const invitation = await Invitation.findOne({
      slug: req.params.slug.toLowerCase(),
      isPublished: true,
    }).lean();

    if (!invitation) {
      throw new ApiError(404, 'Wedding invitation not found or not published');
    }

    const [wedding, publicEvents] = await Promise.all([
      Wedding.findById(invitation.weddingId)
        .select('partnerOneName partnerTwoName weddingDate city venueName coverImage theme slug')
        .lean(),
      Event.find({ weddingId: invitation.weddingId, isPublicOnInvite: true })
        .select('title eventType date startTime endTime location dressCode description')
        .sort({ date: 1, startTime: 1 })
        .lean(),
    ]);

    if (!wedding) {
      throw new ApiError(404, 'Wedding details unavailable');
    }

    res.status(200).json(
      new ApiResponse(200, {
        invitation: {
          slug: invitation.slug,
          template: invitation.template,
          headline: invitation.headline,
          story: invitation.story,
          venueAddress: invitation.venueAddress,
          googleMapsUrl: invitation.googleMapsUrl,
          couplePhotos: invitation.couplePhotos,
          dressCode: invitation.dressCode,
          allowPublicRsvp: invitation.allowPublicRsvp,
          rsvpDeadline: invitation.rsvpDeadline,
        },
        wedding,
        events: publicEvents,
      })
    );
  })
);

// Public RSVP via public wedding slug
router.post(
  '/public/:slug/rsvp',
  validate(publicRsvpSchema),
  asyncHandler(async (req, res) => {
    const invitation = await Invitation.findOne({
      slug: req.params.slug.toLowerCase(),
      isPublished: true,
    });
    if (!invitation || !invitation.allowPublicRsvp) {
      throw new ApiError(403, 'Public RSVP is currently closed for this wedding');
    }

    const wedding = await Wedding.findById(invitation.weddingId);
    if (!wedding) throw new ApiError(404, 'Wedding not found');

    const guest = await Guest.create({
      weddingId: wedding._id,
      fullName: req.body.fullName,
      email: req.body.email,
      phone: req.body.phone,
      rsvpStatus: req.body.rsvpStatus,
      attendanceConfirmed: req.body.rsvpStatus === RSVP_STATUS.ACCEPTED,
      plusOnes: req.body.plusOnes,
      mealPreference: req.body.mealPreference,
      notes: req.body.notes,
      rsvpToken: generateRandomToken(12),
    });

    await createNotification({
      recipientId: wedding.coupleUserId,
      type: 'RSVP_UPDATE',
      title: 'New Wedding RSVP',
      message: `${guest.fullName} responded ${guest.rsvpStatus} (${1 + guest.plusOnes} guest(s)).`,
      link: '/dashboard/guests',
    });

    // Return sanitized confirmation (never expose other guests)
    res.status(201).json(
      new ApiResponse(
        201,
        {
          rsvpConfirmation: {
            fullName: guest.fullName,
            rsvpStatus: guest.rsvpStatus,
            plusOnes: guest.plusOnes,
            mealPreference: guest.mealPreference,
          },
        },
        'Thank you! Your RSVP has been recorded.'
      )
    );
  })
);

// Tokenized individual guest RSVP lookup & response (scoped strictly to that single guest token)
router.get(
  '/guest-rsvp/:token',
  asyncHandler(async (req, res) => {
    const guest = await Guest.findOne({ rsvpToken: req.params.token })
      .select('fullName rsvpStatus plusOnes mealPreference invitedEvents weddingId')
      .lean();
    if (!guest) throw new ApiError(404, 'Invalid RSVP link');

    const wedding = await Wedding.findById(guest.weddingId)
      .select('partnerOneName partnerTwoName weddingDate city venueName slug')
      .lean();

    res.status(200).json(new ApiResponse(200, { guest, wedding }));
  })
);

router.post(
  '/guest-rsvp/:token',
  validate(
    z.object({
      rsvpStatus: z.enum([RSVP_STATUS.ACCEPTED, RSVP_STATUS.DECLINED]),
      plusOnes: z.coerce.number().int().min(0).max(10).optional(),
      mealPreference: z
        .enum(['Vegetarian', 'Jain', 'Non-Vegetarian', 'Vegan', 'No Preference'])
        .optional(),
      notes: z.string().trim().max(300).optional(),
    })
  ),
  asyncHandler(async (req, res) => {
    const guest = await Guest.findOne({ rsvpToken: req.params.token });
    if (!guest) throw new ApiError(404, 'Invalid RSVP link');

    guest.rsvpStatus = req.body.rsvpStatus;
    guest.attendanceConfirmed = req.body.rsvpStatus === RSVP_STATUS.ACCEPTED;
    if (req.body.plusOnes !== undefined) guest.plusOnes = req.body.plusOnes;
    if (req.body.mealPreference !== undefined) guest.mealPreference = req.body.mealPreference;
    if (req.body.notes !== undefined) guest.notes = req.body.notes;
    await guest.save();

    const wedding = await Wedding.findById(guest.weddingId);
    if (wedding) {
      await createNotification({
        recipientId: wedding.coupleUserId,
        type: 'RSVP_UPDATE',
        title: 'Guest RSVP Updated',
        message: `${guest.fullName} marked RSVP as ${guest.rsvpStatus}.`,
        link: '/dashboard/guests',
      });
    }

    res.status(200).json(
      new ApiResponse(
        200,
        {
          guest: {
            fullName: guest.fullName,
            rsvpStatus: guest.rsvpStatus,
            plusOnes: guest.plusOnes,
            mealPreference: guest.mealPreference,
          },
        },
        'RSVP updated successfully'
      )
    );
  })
);

module.exports = router;
