const Booking = require('../models/Booking');
const Vendor = require('../models/Vendor');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const bookingService = require('../services/bookingService');
const { resolveAuthorizedWedding } = require('../services/accessService');
const { ROLES } = require('../utils/constants');

const createBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.createBookingRequest(req.user, req.body);
  const populated = await Booking.findById(booking._id)
    .populate('vendorId', 'businessName category city coverImage')
    .populate('weddingId', 'partnerOneName partnerTwoName city weddingDate');
  res.status(201).json(new ApiResponse(201, { booking: populated }, 'Booking request submitted'));
});

const listBookings = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(50, Math.max(1, Number(limit) || 20));
  const filter = {};

  if (status) {
    filter.status = status;
  }

  if (req.user.role === ROLES.COUPLE) {
    filter.coupleUserId = req.user._id;
  } else if (req.user.role === ROLES.VENDOR) {
    const vendor = await Vendor.findOne({ userId: req.user._id });
    if (!vendor) {
      return res.status(200).json(new ApiResponse(200, { bookings: [] }));
    }
    filter.vendorId = vendor._id;
  } else if (req.user.role === ROLES.PLANNER) {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'coordinateVendors'
    );
    filter.weddingId = wedding._id;
  }

  const [bookings, total] = await Promise.all([
    Booking.find(filter)
      .populate('vendorId', 'businessName category city coverImage phone email')
      .populate('weddingId', 'partnerOneName partnerTwoName city weddingDate uniqueCode')
      .populate('coupleUserId', 'name email phone')
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum)
      .lean(),
    Booking.countDocuments(filter),
  ]);

  res.status(200).json(
    new ApiResponse(200, { bookings }, 'Bookings fetched', {
      page: pageNum,
      limit: limitNum,
      total,
      totalPages: Math.ceil(total / limitNum) || 1,
    })
  );
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId)
    .populate('vendorId', 'businessName category city coverImage userId')
    .populate('weddingId', 'partnerOneName partnerTwoName city weddingDate');

  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const isCouple = booking.coupleUserId.toString() === req.user._id.toString();
  const isVendor = booking.vendorId?.userId?.toString() === req.user._id.toString();
  if (!isCouple && !isVendor && req.user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'Access denied to this booking');
  }

  res.status(200).json(new ApiResponse(200, { booking }));
});

const updateBookingStatus = asyncHandler(async (req, res) => {
  const updated = await bookingService.transitionBookingStatus(
    req.user,
    req.params.bookingId,
    req.body.status,
    req.body.vendorNotes
  );
  res.status(200).json(new ApiResponse(200, { booking: updated }, 'Booking status updated'));
});

module.exports = {
  createBooking,
  listBookings,
  getBookingById,
  updateBookingStatus,
};
