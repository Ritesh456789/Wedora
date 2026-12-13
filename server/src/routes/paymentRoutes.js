const crypto = require('crypto');
const express = require('express');
const { z } = require('zod');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const Vendor = require('../models/Vendor');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const env = require('../config/env');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { createNotification } = require('../services/notificationService');
const { generateCode } = require('../utils/slugify');
const { BOOKING_STATUS, PAYMENT_STATUS, ROLES } = require('../utils/constants');

const router = express.Router();

const initiateSchema = z.object({
  bookingId: z.string().min(10),
  paymentType: z.enum(['ADVANCE', 'BALANCE', 'FULL']).default('ADVANCE'),
  method: z.enum(['UPI', 'CARD', 'NETBANKING', 'SIMULATED_GATEWAY']).default('SIMULATED_GATEWAY'),
});

const confirmSimulatedSchema = z.object({
  paymentId: z.string().min(10),
  simulateOutcome: z.enum(['SUCCESS', 'FAIL']).default('SUCCESS'),
});

const applySuccessfulPayment = async (payment, providerPaymentId = '') => {
  if (payment.status === 'SUCCEEDED') return payment;

  const booking = await Booking.findById(payment.bookingId);
  if (!booking) throw new ApiError(404, 'Booking not found');

  payment.status = 'SUCCEEDED';
  payment.verifiedAt = new Date();
  if (providerPaymentId) payment.providerPaymentId = providerPaymentId;
  await payment.save();

  booking.paidAmount = (booking.paidAmount || 0) + payment.amount;
  if (booking.paidAmount >= booking.totalAmount) {
    booking.paymentStatus = PAYMENT_STATUS.PAID;
  } else if (booking.paidAmount > 0) {
    booking.paymentStatus = PAYMENT_STATUS.ADVANCE_PAID;
  }
  await booking.save();

  const vendor = await Vendor.findById(booking.vendorId);
  if (vendor) {
    await createNotification({
      recipientId: vendor.userId,
      type: 'PAYMENT_SUCCESS',
      title: 'Payment Received',
      message: `₹${payment.amount.toLocaleString('en-IN')} received for booking ${booking.bookingCode}.`,
      link: '/vendor/earnings',
    });
  }

  return payment;
};

router.get(
  '/',
  protect,
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.user.role === ROLES.COUPLE) {
      filter.coupleUserId = req.user._id;
    } else if (req.user.role === ROLES.VENDOR) {
      const vendor = await Vendor.findOne({ userId: req.user._id });
      if (!vendor) return res.status(200).json(new ApiResponse(200, { payments: [] }));
      filter.vendorId = vendor._id;
    }

    const payments = await Payment.find(filter)
      .populate('bookingId', 'bookingCode eventFunction dateKey totalAmount status')
      .populate('vendorId', 'businessName category')
      .sort({ createdAt: -1 })
      .lean();

    res.status(200).json(new ApiResponse(200, { payments }));
  })
);

router.post(
  '/initiate',
  protect,
  authorize(ROLES.COUPLE),
  validate(initiateSchema),
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.body.bookingId);
    if (!booking) throw new ApiError(404, 'Booking not found');
    if (booking.coupleUserId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Unauthorized booking payment');
    }
    if (![BOOKING_STATUS.ACCEPTED, BOOKING_STATUS.CONFIRMED].includes(booking.status)) {
      throw new ApiError(400, 'Booking must be ACCEPTED or CONFIRMED before making payment');
    }

    const remainingDue = Math.max(0, booking.totalAmount - (booking.paidAmount || 0));
    if (remainingDue <= 0) {
      throw new ApiError(400, 'This booking is already fully paid');
    }

    let amount = remainingDue;
    if (req.body.paymentType === 'ADVANCE') {
      amount = Math.min(remainingDue, booking.advanceAmount || Math.round(booking.totalAmount * 0.25));
    }

    const payment = await Payment.create({
      transactionRef: generateCode('PAY'),
      bookingId: booking._id,
      weddingId: booking.weddingId,
      coupleUserId: req.user._id,
      vendorId: booking.vendorId,
      amount,
      paymentType: req.body.paymentType,
      provider: env.payment.provider === 'RAZORPAY' ? 'RAZORPAY' : 'SIMULATED',
      providerOrderId: `order_${crypto.randomBytes(6).toString('hex')}`,
      method: req.body.method,
      status: 'PENDING',
    });

    res.status(201).json(
      new ApiResponse(201, { payment }, 'Payment order initiated')
    );
  })
);

router.post(
  '/confirm-simulated',
  protect,
  authorize(ROLES.COUPLE),
  validate(confirmSimulatedSchema),
  asyncHandler(async (req, res) => {
    const payment = await Payment.findById(req.body.paymentId);
    if (!payment) throw new ApiError(404, 'Payment record not found');
    if (payment.coupleUserId.toString() !== req.user._id.toString()) {
      throw new ApiError(403, 'Unauthorized payment confirmation');
    }
    if (payment.provider !== 'SIMULATED') {
      throw new ApiError(400, 'Live gateway payments must be confirmed via verified server webhook');
    }

    if (req.body.simulateOutcome === 'FAIL') {
      payment.status = 'FAILED';
      payment.failureReason = 'Simulated gateway failure';
      await payment.save();
      return res.status(200).json(new ApiResponse(200, { payment }, 'Simulated payment marked failed'));
    }

    const updated = await applySuccessfulPayment(
      payment,
      `sim_pay_${crypto.randomBytes(6).toString('hex')}`
    );
    res.status(200).json(new ApiResponse(200, { payment: updated }, 'Payment confirmed successfully'));
  })
);

// Razorpay server-side callback/webhook verification abstraction
router.post(
  '/webhook/razorpay',
  asyncHandler(async (req, res) => {
    const signature = req.headers['x-razorpay-signature'];
    const secret = env.payment.razorpayWebhookSecret;

    if (!secret || secret.startsWith('rzp_') === false || !signature) {
      throw new ApiError(401, 'Invalid or missing payment webhook signature');
    }

    const expected = crypto
      .createHmac('sha256', secret)
      .update(JSON.stringify(req.body))
      .digest('hex');

    if (signature !== expected) {
      throw new ApiError(401, 'Webhook signature mismatch');
    }

    const orderId = req.body?.payload?.payment?.entity?.order_id;
    const providerPaymentId = req.body?.payload?.payment?.entity?.id;
    if (!orderId) {
      throw new ApiError(400, 'Invalid Razorpay webhook payload');
    }

    const payment = await Payment.findOne({ providerOrderId: orderId });
    if (!payment) {
      throw new ApiError(404, 'Payment order not found');
    }

    await applySuccessfulPayment(payment, providerPaymentId);
    res.status(200).json(new ApiResponse(200, { received: true }));
  })
);

module.exports = router;
