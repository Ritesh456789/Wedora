const express = require('express');
const { z } = require('zod');
const Event = require('../models/Event');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { resolveAuthorizedWedding } = require('../services/accessService');
const { EVENT_TYPES, ROLES } = require('../utils/constants');

const router = express.Router();

const eventSchema = z.object({
  title: z.string().trim().min(2).max(100),
  eventType: z.enum(EVENT_TYPES).default('Wedding'),
  date: z.coerce.date(),
  startTime: z.string().trim().max(20).default('18:00'),
  endTime: z.string().trim().max(20).default('23:00'),
  location: z.string().trim().max(200).optional().default(''),
  description: z.string().trim().max(1000).optional().default(''),
  dressCode: z.string().trim().max(120).optional().default(''),
  linkedVendors: z.array(z.string()).optional().default([]),
  isPublicOnInvite: z.boolean().optional().default(true),
});

router.use(protect, authorize(ROLES.COUPLE, ROLES.PLANNER, ROLES.ADMIN));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageEvents'
    );
    const events = await Event.find({ weddingId: wedding._id })
      .populate('linkedVendors', 'businessName category city')
      .sort({ date: 1, startTime: 1 })
      .lean();

    res.status(200).json(new ApiResponse(200, { events }));
  })
);

router.post(
  '/',
  validate(eventSchema),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageEvents'
    );
    const event = await Event.create({
      ...req.body,
      weddingId: wedding._id,
    });
    res.status(201).json(new ApiResponse(201, { event }, 'Event scheduled'));
  })
);

router.patch(
  '/:eventId',
  validate(eventSchema.partial()),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageEvents'
    );
    const event = await Event.findOneAndUpdate(
      { _id: req.params.eventId, weddingId: wedding._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!event) throw new ApiError(404, 'Event not found');
    res.status(200).json(new ApiResponse(200, { event }, 'Event updated'));
  })
);

router.delete(
  '/:eventId',
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageEvents'
    );
    const deleted = await Event.findOneAndDelete({
      _id: req.params.eventId,
      weddingId: wedding._id,
    });
    if (!deleted) throw new ApiError(404, 'Event not found');
    res.status(200).json(new ApiResponse(200, null, 'Event deleted'));
  })
);

module.exports = router;
