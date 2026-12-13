const { z } = require('zod');

const weddingSchema = z.object({
  partnerOneName: z.string().trim().min(2).max(60),
  partnerTwoName: z.string().trim().min(2).max(60),
  weddingDate: z.coerce.date(),
  city: z.string().trim().min(2).max(60),
  venueName: z.string().trim().max(150).optional().default(''),
  estimatedGuests: z.coerce.number().int().min(1).max(50000).optional().default(200),
  totalBudget: z.coerce.number().min(0).max(1000000000).optional().default(1500000),
  description: z.string().trim().max(1200).optional().default(''),
  theme: z.string().trim().max(80).optional().default('Royal Heritage Ivory'),
});

const assignPlannerSchema = z.object({
  plannerEmail: z.string().trim().email().toLowerCase(),
  notes: z.string().trim().max(500).optional().default(''),
  permissions: z
    .object({
      manageTasks: z.boolean().default(true),
      manageEvents: z.boolean().default(true),
      coordinateVendors: z.boolean().default(true),
      viewBudget: z.boolean().default(true),
    })
    .optional(),
});

module.exports = { weddingSchema, assignPlannerSchema };
