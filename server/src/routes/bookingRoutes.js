const express = require('express');
const bookingController = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');
const { createBookingSchema, updateBookingStatusSchema } = require('../validators/bookingValidator');

const router = express.Router();

router.use(protect);

router.get('/', bookingController.listBookings);
router.post(
  '/',
  authorize(ROLES.COUPLE),
  validate(createBookingSchema),
  bookingController.createBooking
);
router.get('/:bookingId', bookingController.getBookingById);
router.patch(
  '/:bookingId/status',
  validate(updateBookingStatusSchema),
  bookingController.updateBookingStatus
);

module.exports = router;
