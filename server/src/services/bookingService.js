const Booking = require('../models/Booking');
const Vendor = require('../models/Vendor');
const VendorPackage = require('../models/VendorPackage');
const VendorAvailability = require('../models/VendorAvailability');
const Wedding = require('../models/Wedding');
const ApiError = require('../utils/ApiError');
const { generateCode } = require('../utils/slugify');
const {
  BOOKING_STATUS,
  VALID_BOOKING_TRANSITIONS,
  ROLES,
} = require('../utils/constants');
const { createNotification } = require('./notificationService');
const { sendEmail } = require('./emailService');

const checkVendorDateAvailability = async (vendor, dateKey, excludeBookingId = null) => {
  const availabilityOverride = await VendorAvailability.findOne({
    vendorId: vendor._id,
    dateKey,
  }).lean();

  if (availabilityOverride?.isBlocked) {
    throw new ApiError(409, `Vendor is unavailable on ${dateKey} (date blocked).`);
  }

  const maxAllowed = availabilityOverride?.maxBookingsOverride || vendor.maxDailyBookings || 1;

  const query = {
    vendorId: vendor._id,
    dateKey,
    status: { $in: [BOOKING_STATUS.CONFIRMED, BOOKING_STATUS.COMPLETED] },
  };
  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  const confirmedCount = await Booking.countDocuments(query);
  if (confirmedCount >= maxAllowed) {
    throw new ApiError(
      409,
      `Vendor already has maximum confirmed bookings (${maxAllowed}) on ${dateKey}.`
    );
  }
};

const createBookingRequest = async (user, payload) => {
  const wedding = await Wedding.findOne({ coupleUserId: user._id });
  if (!wedding) {
    throw new ApiError(400, 'Please create your wedding profile before booking a vendor.');
  }

  const vendor = await Vendor.findById(payload.vendorId);
  if (!vendor || vendor.verificationStatus === 'REJECTED') {
    throw new ApiError(404, 'Vendor not found');
  }

  const pkg = await VendorPackage.findOne({
    _id: payload.packageId,
    vendorId: vendor._id,
    isActive: true,
  });
  if (!pkg) {
    throw new ApiError(404, 'Selected package is not available for this vendor');
  }

  await checkVendorDateAvailability(vendor, payload.eventDate);

  const totalAmount = pkg.price;
  const advanceAmount = Math.round(totalAmount * 0.25); // 25% standard booking advance

  const booking = await Booking.create({
    bookingCode: generateCode('BK'),
    weddingId: wedding._id,
    coupleUserId: user._id,
    vendorId: vendor._id,
    packageId: pkg._id,
    eventId: payload.eventId || null,
    eventDate: new Date(`${payload.eventDate}T12:00:00.000Z`),
    dateKey: payload.eventDate,
    eventFunction: payload.eventFunction,
    packageSnapshot: {
      title: pkg.title,
      price: pkg.price,
      deliverables: pkg.deliverables || [],
    },
    totalAmount,
    advanceAmount,
    paidAmount: 0,
    status: BOOKING_STATUS.PENDING,
    coupleNotes: payload.coupleNotes || '',
  });

  await createNotification({
    recipientId: vendor.userId,
    type: 'BOOKING_REQUEST',
    title: 'New Booking Request',
    message: `${wedding.partnerOneName} & ${wedding.partnerTwoName} requested "${pkg.title}" for ${payload.eventDate}.`,
    link: '/vendor/bookings',
    metadata: { bookingId: booking._id, bookingCode: booking.bookingCode },
  });

  await sendEmail({
    to: vendor.email,
    subject: `New Wedora Booking Request (${booking.bookingCode})`,
    html: `<p>You received a booking request for <strong>${pkg.title}</strong> on ${payload.eventDate}.</p>`,
    text: `New booking request ${booking.bookingCode} for ${payload.eventDate}.`,
  });

  return booking;
};

const transitionBookingStatus = async (user, bookingId, nextStatus, vendorNotes) => {
  const booking = await Booking.findById(bookingId);
  if (!booking) {
    throw new ApiError(404, 'Booking not found');
  }

  const vendor = await Vendor.findById(booking.vendorId);
  if (!vendor) {
    throw new ApiError(404, 'Associated vendor not found');
  }

  const isCoupleOwner = booking.coupleUserId.toString() === user._id.toString();
  const isVendorOwner = vendor.userId.toString() === user._id.toString();
  const isAdmin = user.role === ROLES.ADMIN;

  if (!isCoupleOwner && !isVendorOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to update this booking');
  }

  const allowedNext = VALID_BOOKING_TRANSITIONS[booking.status] || [];
  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      400,
      `Invalid booking status transition from ${booking.status} to ${nextStatus}`
    );
  }

  // Enforce role-specific transition permissions
  if (['ACCEPTED', 'REJECTED', 'COMPLETED'].includes(nextStatus) && !isVendorOwner && !isAdmin) {
    throw new ApiError(403, `Only the vendor can mark a booking as ${nextStatus}`);
  }
  if (nextStatus === BOOKING_STATUS.CONFIRMED && !isCoupleOwner && !isAdmin) {
    throw new ApiError(403, 'Only the couple can confirm an accepted booking');
  }

  // Re-check availability right before confirming to prevent conflicting bookings
  if (nextStatus === BOOKING_STATUS.CONFIRMED) {
    await checkVendorDateAvailability(vendor, booking.dateKey, booking._id);
    vendor.totalBookings = (vendor.totalBookings || 0) + 1;
    await vendor.save();
  }

  booking.status = nextStatus;
  if (vendorNotes !== undefined && (isVendorOwner || isAdmin)) {
    booking.vendorNotes = vendorNotes;
  }
  await booking.save();

  // Notify opposite party
  if (nextStatus === BOOKING_STATUS.ACCEPTED || nextStatus === BOOKING_STATUS.REJECTED) {
    await createNotification({
      recipientId: booking.coupleUserId,
      type: nextStatus === BOOKING_STATUS.ACCEPTED ? 'BOOKING_ACCEPTED' : 'BOOKING_REJECTED',
      title:
        nextStatus === BOOKING_STATUS.ACCEPTED
          ? 'Booking Request Accepted'
          : 'Booking Request Declined',
      message: `${vendor.businessName} ${nextStatus.toLowerCase()} your request for ${booking.dateKey}.`,
      link: '/dashboard/bookings',
      metadata: { bookingId: booking._id },
    });
  } else if (nextStatus === BOOKING_STATUS.CONFIRMED) {
    await createNotification({
      recipientId: vendor.userId,
      type: 'BOOKING_CONFIRMED',
      title: 'Booking Confirmed',
      message: `Booking ${booking.bookingCode} for ${booking.dateKey} has been confirmed by the couple.`,
      link: '/vendor/bookings',
      metadata: { bookingId: booking._id },
    });
  }

  return booking;
};

module.exports = {
  checkVendorDateAvailability,
  createBookingRequest,
  transitionBookingStatus,
};
