const express = require('express');
const { z } = require('zod');
const { parse } = require('csv-parse/sync');
const multer = require('multer');
const Guest = require('../models/Guest');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { resolveAuthorizedWedding } = require('../services/accessService');
const { generateRandomToken } = require('../utils/tokenUtils');
const { RSVP_STATUS, ROLES } = require('../utils/constants');

const router = express.Router();
const csvUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
});

const guestSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email().optional().or(z.literal('')).default(''),
  phone: z.string().trim().max(20).optional().default(''),
  group: z
    .enum(['Bride Family', 'Groom Family', 'Friends', 'Colleagues', 'VIP', 'Other'])
    .default('Friends'),
  side: z.enum(['Bride', 'Groom', 'Both']).default('Both'),
  rsvpStatus: z.enum(Object.values(RSVP_STATUS)).default(RSVP_STATUS.PENDING),
  plusOnes: z.coerce.number().int().min(0).max(10).default(0),
  mealPreference: z
    .enum(['Vegetarian', 'Jain', 'Non-Vegetarian', 'Vegan', 'No Preference'])
    .default('Vegetarian'),
  invitedEvents: z.array(z.string().trim()).optional().default(['Wedding']),
  notes: z.string().trim().max(300).optional().default(''),
});

router.use(protect, authorize(ROLES.COUPLE, ROLES.PLANNER, ROLES.ADMIN));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const { q, group, rsvpStatus, page = 1, limit = 20 } = req.query;

    const filter = { weddingId: wedding._id };
    if (group) filter.group = group;
    if (rsvpStatus) filter.rsvpStatus = rsvpStatus;
    if (q && q.trim()) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ fullName: regex }, { email: regex }, { phone: regex }];
    }

    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));

    const [guests, total, allGuests] = await Promise.all([
      Guest.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum)
        .lean(),
      Guest.countDocuments(filter),
      Guest.find({ weddingId: wedding._id }).select('rsvpStatus plusOnes').lean(),
    ]);

    const summary = allGuests.reduce(
      (acc, g) => {
        acc.total += 1;
        if (g.rsvpStatus === RSVP_STATUS.ACCEPTED) {
          acc.accepted += 1;
          acc.headcount += 1 + (g.plusOnes || 0);
        } else if (g.rsvpStatus === RSVP_STATUS.DECLINED) {
          acc.declined += 1;
        } else {
          acc.pending += 1;
        }
        return acc;
      },
      { total: 0, accepted: 0, pending: 0, declined: 0, headcount: 0 }
    );

    res.status(200).json(
      new ApiResponse(
        200,
        { guests, summary },
        'Guests fetched',
        {
          page: pageNum,
          limit: limitNum,
          total,
          totalPages: Math.ceil(total / limitNum) || 1,
        }
      )
    );
  })
);

router.post(
  '/',
  validate(guestSchema),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const guest = await Guest.create({
      ...req.body,
      weddingId: wedding._id,
      attendanceConfirmed: req.body.rsvpStatus === RSVP_STATUS.ACCEPTED,
      rsvpToken: generateRandomToken(12),
    });
    res.status(201).json(new ApiResponse(201, { guest }, 'Guest added'));
  })
);

router.post(
  '/import-csv',
  csvUpload.single('file'),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    if (!req.file || !req.file.buffer) {
      throw new ApiError(400, 'Please upload a CSV file');
    }

    let records;
    try {
      records = parse(req.file.buffer.toString('utf8'), {
        columns: true,
        skip_empty_lines: true,
        trim: true,
      });
    } catch (_err) {
      throw new ApiError(400, 'Invalid CSV format');
    }

    if (!records.length) {
      throw new ApiError(400, 'CSV file contains no rows');
    }

    const docs = records
      .filter((r) => r.fullName || r.name || r.Name)
      .slice(0, 500)
      .map((r) => ({
        weddingId: wedding._id,
        fullName: (r.fullName || r.name || r.Name).trim(),
        email: (r.email || r.Email || '').trim().toLowerCase(),
        phone: (r.phone || r.Phone || '').trim(),
        group: ['Bride Family', 'Groom Family', 'Friends', 'Colleagues', 'VIP', 'Other'].includes(r.group)
          ? r.group
          : 'Friends',
        side: ['Bride', 'Groom', 'Both'].includes(r.side) ? r.side : 'Both',
        mealPreference: ['Vegetarian', 'Jain', 'Non-Vegetarian', 'Vegan', 'No Preference'].includes(
          r.mealPreference
        )
          ? r.mealPreference
          : 'Vegetarian',
        rsvpStatus: RSVP_STATUS.PENDING,
        rsvpToken: generateRandomToken(12),
      }));

    if (!docs.length) {
      throw new ApiError(400, 'No valid guest rows found (expected column "fullName" or "name")');
    }

    const inserted = await Guest.insertMany(docs);
    res.status(201).json(
      new ApiResponse(201, { importedCount: inserted.length, guests: inserted }, `${inserted.length} guests imported`)
    );
  })
);

router.patch(
  '/:guestId',
  validate(guestSchema.partial()),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const guest = await Guest.findOne({ _id: req.params.guestId, weddingId: wedding._id });
    if (!guest) throw new ApiError(404, 'Guest not found');

    Object.assign(guest, req.body);
    if (req.body.rsvpStatus) {
      guest.attendanceConfirmed = req.body.rsvpStatus === RSVP_STATUS.ACCEPTED;
    }
    await guest.save();
    res.status(200).json(new ApiResponse(200, { guest }, 'Guest updated'));
  })
);

router.delete(
  '/:guestId',
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const deleted = await Guest.findOneAndDelete({
      _id: req.params.guestId,
      weddingId: wedding._id,
    });
    if (!deleted) throw new ApiError(404, 'Guest not found');
    res.status(200).json(new ApiResponse(200, null, 'Guest deleted'));
  })
);

module.exports = router;
