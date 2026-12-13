const { z } = require('zod');
const { BOOKING_STATUS } = require('../utils/constants');

const createBookingSchema = z.object({
  vendorId: z.string().min(10, 'Vendor ID is required'),
  packageId: z.string().min(10, 'Package ID is required'),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Event date must be YYYY-MM-DD'),
  eventFunction: z.string().trim().min(2).max(60).optional().default('Wedding'),
  eventId: z.string().optional().nullable(),
  coupleNotes: z.string().trim().max(1000).optional().default(''),
});

const updateBookingStatusSchema = z.object({
  status: z.enum(Object.values(BOOKING_STATUS)),
  vendorNotes: z.string().trim().max(1000).optional(),
});

module.exports = {
  createBookingSchema,
  updateBookingStatusSchema,
};
