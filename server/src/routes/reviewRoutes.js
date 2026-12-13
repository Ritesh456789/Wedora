const express = require('express');
const { z } = require('zod');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Vendor = require('../models/Vendor');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { BOOKING_STATUS, ROLES } = require('../utils/constants');

const router = express.Router();

const createReviewSchema = z.object({
  bookingId: z.string().min(10),
  rating: z.coerce.number().int().min(1).max(5),
  title: z.string().trim().max(120).optional().default(''),
  comment: z.string().trim().min(5).max(1500),
});

const recalculateVendorRating = async (vendorId) => {
  const stats = await Review.aggregate([
    { $match: { vendorId, moderationStatus: 'APPROVED' } },
    {
      $group: {
        _id: '$vendorId',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const avg = stats[0] ? Math.round(stats[0].avgRating * 10) / 10 : 0;
  const count = stats[0] ? stats[0].count : 0;
  await Vendor.findByIdAndUpdate(vendorId, { averageRating: avg, totalReviews: count });
};

router.get(
  '/vendor/:vendorId',
  asyncHandler(async (req, res) => {
    const reviews = await Review.find({
      vendorId: req.params.vendorId,
      moderationStatus: 'APPROVED',
    })
      .populate('coupleUserId', 'name avatar')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json(new ApiResponse(200, { reviews }));
  })
);

router.post(
  '/',
  protect,
  authorize(ROLES.COUPLE),
  validate(createReviewSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.body.bookingId);
    if (!booking) throw new ApiError(404, 'Booking not found');
    if (booking.coupleUserId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'You can only review your own bookings');
    }
    if (booking.status !== BOOKING_STATUS.COMPLETED) {
      throw new ApiError(400, 'Verified reviews can only be submitted after booking completion');
    }

    const existing = await Review.findOne({ bookingId: booking._id });
    if (existing) {
      throw new ApiError(409, 'You have already reviewed this booking');
    }

    const review = await Review.create({
      vendorId: booking.vendorId,
      coupleUserId: req.user._id,
      bookingId: booking._id,
      rating: req.body.rating,
      title: req.body.title,
      comment: req.body.comment,
      isVerifiedBooking: true,
    });

    await recalculateVendorRating(booking.vendorId);
    res.status(201).json(new ApiResponse(201, { review }, 'Verified review submitted'));
  })
);

router.post(
  '/:reviewId/respond',
  protect,
  authorize(ROLES.VENDOR),
  validate(z.object({ message: z.string().trim().min(2).max(1000) })),
  asyncHandler(async (req, res) => {
    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) throw new ApiError(404, 'Vendor profile not found');

    const review = await Review.findById(req.params.reviewId);
    if (!review) throw new ApiError(404, 'Review not found');
    if (review.vendorId.toString() !== vendor._id.toString()) {
      throw new ApiError(403, 'You can only respond to reviews for your own business');
    }

    review.vendorResponse = {
      message: req.body.message,
      respondedAt: new Date(),
    };
    await review.save();
    res.status(200).json(new ApiResponse(200, { review }, 'Response posted'));
  })
);

router.post(
  '/:reviewId/report',
  protect,
  validate(z.object({ reason: z.string().trim().min(3).max(300) })),
  asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndUpdate(
      req.params.reviewId,
      { isReported: true, reportReason: req.body.reason, moderationStatus: 'FLAGGED' },
      { new: true }
    );
    if (!review) throw new ApiError(404, 'Review not found');
    res.status(200).json(new ApiResponse(200, { review }, 'Review flagged for admin moderation'));
  })
);

module.exports = router;
module.exports.recalculateVendorRating = recalculateVendorRating;
