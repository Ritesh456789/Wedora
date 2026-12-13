const express = require('express');
const { z } = require('zod');
const User = require('../models/User');
const Vendor = require('../models/Vendor');
const Booking = require('../models/Booking');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Category = require('../models/Category');
const Wedding = require('../models/Wedding');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createNotification } = require('../services/notificationService');
const { recalculateVendorRating } = require('./reviewRoutes');
const { slugify } = require('../utils/slugify');
const { ROLES, BOOKING_STATUS } = require('../utils/constants');

const router = express.Router();

router.use(protect, authorize(ROLES.ADMIN));

router.get(
  '/overview',
  asyncHandler(async (_req, res) => {
    const [
      totalUsers,
      totalCouples,
      totalVendors,
      totalPlanners,
      verifiedVendors,
      pendingVendors,
      totalWeddings,
      totalBookings,
      completedBookings,
      cancelledBookings,
      revenueAgg,
      flaggedReviews,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: ROLES.COUPLE }),
      Vendor.countDocuments(),
      User.countDocuments({ role: ROLES.PLANNER }),
      Vendor.countDocuments({ isVerified: true }),
      Vendor.countDocuments({ verificationStatus: 'PENDING' }),
      Wedding.countDocuments(),
      Booking.countDocuments(),
      Booking.countDocuments({ status: BOOKING_STATUS.COMPLETED }),
      Booking.countDocuments({ status: BOOKING_STATUS.CANCELLED }),
      Payment.aggregate([
        { $match: { status: 'SUCCEEDED' } },
        { $group: { _id: null, totalVolume: { $sum: '$amount' }, count: { $sum: 1 } } },
      ]),
      Review.countDocuments({ $or: [{ isReported: true }, { moderationStatus: 'FLAGGED' }] }),
    ]);

    res.status(200).json(
      new ApiResponse(200, {
        metrics: {
          totalUsers,
          totalCouples,
          totalVendors,
          totalPlanners,
          verifiedVendors,
          pendingVendors,
          totalWeddings,
          totalBookings,
          completedBookings,
          cancelledBookings,
          transactionVolume: revenueAgg[0]?.totalVolume || 0,
          successfulPayments: revenueAgg[0]?.count || 0,
          flaggedReviews,
        },
      })
    );
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const { role, q, page = 1, limit = 25 } = req.query;
    const filter = {};
    if (role) filter.role = role;
    if (q) {
      const regex = new RegExp(q.trim(), 'i');
      filter.$or = [{ name: regex }, { email: regex }];
    }
    const pageNum = Math.max(1, Number(page) || 1);
    const limitNum = Math.min(100, Math.max(1, Number(limit) || 25));

    const [users, total] = await Promise.all([
      User.find(filter)
        .sort({ createdAt: -1 })
        .skip((pageNum - 1) * limitNum)
        .limit(limitNum),
      User.countDocuments(filter),
    ]);

    res.status(200).json(
      new ApiResponse(200, { users }, 'Users fetched', {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum) || 1,
      })
    );
  })
);

router.patch(
  '/users/:userId/suspend',
  validate(z.object({ isSuspended: z.boolean() })),
  asyncHandler(async (req, res) => {
    if (req.params.userId === req.user._id.toString()) {
      throw new ApiError(400, 'Cannot suspend your own admin account');
    }
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { isSuspended: req.body.isSuspended },
      { new: true }
    );
    if (!user) throw new ApiError(404, 'User not found');
    res.status(200).json(new ApiResponse(200, { user }, 'User suspension status updated'));
  })
);

router.get(
  '/vendors',
  asyncHandler(async (req, res) => {
    const { verificationStatus } = req.query;
    const filter = verificationStatus ? { verificationStatus } : {};
    const vendors = await Vendor.find(filter)
      .populate('userId', 'name email isSuspended')
      .sort({ createdAt: -1 })
      .lean();
    res.status(200).json(new ApiResponse(200, { vendors }));
  })
);

router.patch(
  '/vendors/:vendorId/verify',
  validate(
    z.object({
      status: z.enum(['APPROVED', 'REJECTED']),
      notes: z.string().trim().max(300).optional().default(''),
    })
  ),
  asyncHandler(async (req, res) => {
    const vendor = await Vendor.findByIdAndUpdate(
      req.params.vendorId,
      {
        verificationStatus: req.body.status,
        isVerified: req.body.status === 'APPROVED',
        verificationNotes: req.body.notes,
      },
      { new: true }
    );
    if (!vendor) throw new ApiError(404, 'Vendor not found');

    await createNotification({
      recipientId: vendor.userId,
      type: 'VENDOR_VERIFIED',
      title: `Vendor Verification ${req.body.status}`,
      message:
        req.body.status === 'APPROVED'
          ? `Congratulations! ${vendor.businessName} is now a Verified Wedora Vendor.`
          : `Your verification request for ${vendor.businessName} was declined. ${req.body.notes}`,
      link: '/vendor/dashboard',
    });

    res.status(200).json(new ApiResponse(200, { vendor }, 'Vendor verification updated'));
  })
);

router.get(
  '/bookings',
  asyncHandler(async (_req, res) => {
    const bookings = await Booking.find()
      .populate('vendorId', 'businessName category city')
      .populate('weddingId', 'partnerOneName partnerTwoName uniqueCode')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.status(200).json(new ApiResponse(200, { bookings }));
  })
);

router.get(
  '/payments',
  asyncHandler(async (_req, res) => {
    const payments = await Payment.find()
      .populate('vendorId', 'businessName')
      .populate('bookingId', 'bookingCode')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();
    res.status(200).json(new ApiResponse(200, { payments }));
  })
);

router.get(
  '/reviews',
  asyncHandler(async (_req, res) => {
    const reviews = await Review.find()
      .populate('vendorId', 'businessName')
      .populate('coupleUserId', 'name email')
      .sort({ isReported: -1, createdAt: -1 })
      .limit(50)
      .lean();
    res.status(200).json(new ApiResponse(200, { reviews }));
  })
);

router.patch(
  '/reviews/:reviewId/moderate',
  validate(z.object({ moderationStatus: z.enum(['APPROVED', 'FLAGGED', 'HIDDEN']) })),
  asyncHandler(async (req, res) => {
    const review = await Review.findByIdAndUpdate(
      req.params.reviewId,
      {
        moderationStatus: req.body.moderationStatus,
        isReported: req.body.moderationStatus === 'FLAGGED',
      },
      { new: true }
    );
    if (!review) throw new ApiError(404, 'Review not found');
    await recalculateVendorRating(review.vendorId);
    res.status(200).json(new ApiResponse(200, { review }, 'Review moderated'));
  })
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await Category.find().sort({ displayOrder: 1, name: 1 });
    res.status(200).json(new ApiResponse(200, { categories }));
  })
);

router.post(
  '/categories',
  validate(
    z.object({
      name: z.string().trim().min(2).max(60),
      description: z.string().trim().max(300).optional().default(''),
      icon: z.string().trim().max(40).optional().default('Sparkles'),
      isActive: z.boolean().optional().default(true),
      displayOrder: z.coerce.number().int().optional().default(0),
    })
  ),
  asyncHandler(async (req, res) => {
    const category = await Category.create({
      ...req.body,
      slug: slugify(req.body.name),
    });
    res.status(201).json(new ApiResponse(201, { category }, 'Category created'));
  })
);

router.patch(
  '/categories/:categoryId',
  asyncHandler(async (req, res) => {
    const category = await Category.findByIdAndUpdate(req.params.categoryId, req.body, {
      new: true,
      runValidators: true,
    });
    if (!category) throw new ApiError(404, 'Category not found');
    res.status(200).json(new ApiResponse(200, { category }, 'Category updated'));
  })
);

module.exports = router;
