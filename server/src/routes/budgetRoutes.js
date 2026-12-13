const express = require('express');
const { z } = require('zod');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const Wedding = require('../models/Wedding');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { resolveAuthorizedWedding } = require('../services/accessService');
const { BUDGET_CATEGORIES, ROLES } = require('../utils/constants');

const router = express.Router();

const updateBudgetSchema = z.object({
  totalBudget: z.coerce.number().min(0).max(1000000000),
  categoryAllocations: z
    .array(
      z.object({
        category: z.enum(BUDGET_CATEGORIES),
        allocatedAmount: z.coerce.number().min(0),
      })
    )
    .optional(),
});

const expenseSchema = z.object({
  title: z.string().trim().min(2).max(120),
  category: z.enum(BUDGET_CATEGORIES),
  estimatedAmount: z.coerce.number().min(0).default(0),
  paidAmount: z.coerce.number().min(0).default(0),
  pendingAmount: z.coerce.number().min(0).optional(),
  expenseDate: z.coerce.date().optional(),
  paymentMethod: z
    .enum(['UPI', 'Bank Transfer', 'Card', 'Cash', 'Cheque', 'Other'])
    .default('UPI'),
  vendorName: z.string().trim().max(100).optional().default(''),
  notes: z.string().trim().max(500).optional().default(''),
});

router.use(protect, authorize(ROLES.COUPLE, ROLES.PLANNER, ROLES.ADMIN));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'viewBudget'
    );

    let budget = await Budget.findOne({ weddingId: wedding._id }).lean();
    if (!budget) {
      budget = await Budget.create({
        weddingId: wedding._id,
        totalBudget: wedding.totalBudget || 1500000,
      });
    }

    const expenses = await Expense.find({ weddingId: wedding._id })
      .sort({ expenseDate: -1, createdAt: -1 })
      .lean();

    const categoryBreakdown = BUDGET_CATEGORIES.map((category) => {
      const catExpenses = expenses.filter((e) => e.category === category);
      const allocation =
        budget.categoryAllocations?.find((a) => a.category === category)?.allocatedAmount || 0;
      const estimated = catExpenses.reduce((s, e) => s + (e.estimatedAmount || 0), 0);
      const paid = catExpenses.reduce((s, e) => s + (e.paidAmount || 0), 0);
      const pending = catExpenses.reduce((s, e) => s + (e.pendingAmount || 0), 0);
      return {
        category,
        allocated: allocation,
        estimated,
        paid,
        pending,
        count: catExpenses.length,
      };
    });

    const totalPaid = expenses.reduce((s, e) => s + (e.paidAmount || 0), 0);
    const totalPending = expenses.reduce((s, e) => s + (e.pendingAmount || 0), 0);
    const totalEstimated = expenses.reduce((s, e) => s + (e.estimatedAmount || 0), 0);
    const remainingBudget = Math.max(0, (budget.totalBudget || 0) - totalPaid);
    const utilizationPercent = budget.totalBudget
      ? Math.min(100, Math.round((totalPaid / budget.totalBudget) * 100))
      : 0;

    res.status(200).json(
      new ApiResponse(200, {
        budget,
        expenses,
        categoryBreakdown,
        summary: {
          totalBudget: budget.totalBudget,
          totalEstimated,
          totalPaid,
          totalPending,
          remainingBudget,
          utilizationPercent,
        },
      })
    );
  })
);

router.put(
  '/',
  authorize(ROLES.COUPLE, ROLES.ADMIN),
  validate(updateBudgetSchema),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const updateData = { totalBudget: req.body.totalBudget };
    if (req.body.categoryAllocations) {
      updateData.categoryAllocations = req.body.categoryAllocations;
    }

    const budget = await Budget.findOneAndUpdate(
      { weddingId: wedding._id },
      updateData,
      { upsert: true, new: true }
    );
    await Wedding.findByIdAndUpdate(wedding._id, { totalBudget: req.body.totalBudget });

    res.status(200).json(new ApiResponse(200, { budget }, 'Wedding budget updated'));
  })
);

router.post(
  '/expenses',
  authorize(ROLES.COUPLE, ROLES.ADMIN),
  validate(expenseSchema),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const pendingAmount =
      req.body.pendingAmount !== undefined
        ? req.body.pendingAmount
        : Math.max(0, (req.body.estimatedAmount || 0) - (req.body.paidAmount || 0));

    const expense = await Expense.create({
      ...req.body,
      pendingAmount,
      weddingId: wedding._id,
    });
    res.status(201).json(new ApiResponse(201, { expense }, 'Expense added'));
  })
);

router.patch(
  '/expenses/:expenseId',
  authorize(ROLES.COUPLE, ROLES.ADMIN),
  validate(expenseSchema.partial()),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const expense = await Expense.findOne({
      _id: req.params.expenseId,
      weddingId: wedding._id,
    });
    if (!expense) throw new ApiError(404, 'Expense not found');

    Object.assign(expense, req.body);
    if (req.body.pendingAmount === undefined && (req.body.estimatedAmount !== undefined || req.body.paidAmount !== undefined)) {
      expense.pendingAmount = Math.max(0, (expense.estimatedAmount || 0) - (expense.paidAmount || 0));
    }
    await expense.save();
    res.status(200).json(new ApiResponse(200, { expense }, 'Expense updated'));
  })
);

router.delete(
  '/expenses/:expenseId',
  authorize(ROLES.COUPLE, ROLES.ADMIN),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
    const deleted = await Expense.findOneAndDelete({
      _id: req.params.expenseId,
      weddingId: wedding._id,
    });
    if (!deleted) throw new ApiError(404, 'Expense not found');
    res.status(200).json(new ApiResponse(200, null, 'Expense deleted'));
  })
);

module.exports = router;
