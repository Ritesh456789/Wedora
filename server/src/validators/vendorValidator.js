const { z } = require('zod');
const { VENDOR_CATEGORIES } = require('../utils/constants');

const vendorProfileSchema = z.object({
  businessName: z.string().trim().min(2).max(100),
  category: z.enum(VENDOR_CATEGORIES),
  city: z.string().trim().min(2).max(60),
  address: z.string().trim().max(250).optional().default(''),
  phone: z.string().trim().max(20).optional().default(''),
  email: z.string().trim().email().optional().or(z.literal('')).default(''),
  shortDescription: z.string().trim().max(220).optional().default(''),
  description: z.string().trim().min(10).max(2500),
  startingPrice: z.coerce.number().min(1000).max(100000000),
  maxDailyBookings: z.coerce.number().int().min(1).max(20).optional().default(1),
  tags: z.array(z.string().trim().max(30)).max(12).optional().default([]),
});

const packageSchema = z.object({
  title: z.string().trim().min(2).max(100),
  description: z.string().trim().min(5).max(1000),
  price: z.coerce.number().min(500).max(100000000),
  deliverables: z.array(z.string().trim().min(1).max(160)).max(25).optional().default([]),
  durationHours: z.coerce.number().int().min(1).max(240).optional().default(8),
  isPopular: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

const availabilitySchema = z.object({
  dateKey: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'),
  isBlocked: z.boolean().default(true),
  maxBookingsOverride: z.coerce.number().int().min(1).max(20).nullable().optional().default(null),
  note: z.string().trim().max(200).optional().default(''),
});

module.exports = {
  vendorProfileSchema,
  packageSchema,
  availabilitySchema,
};
