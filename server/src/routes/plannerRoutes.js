const express = require('express');
const PlannerAssignment = require('../models/PlannerAssignment');
const Wedding = require('../models/Wedding');
const Event = require('../models/Event');
const Task = require('../models/Task');
const Booking = require('../models/Booking');
const Expense = require('../models/Expense');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const { ROLES, TASK_STATUS } = require('../utils/constants');

const router = express.Router();

router.use(protect, authorize(ROLES.PLANNER, ROLES.ADMIN));

router.get(
  '/dashboard',
  asyncHandler(async (req, res) => {
    const assignments = await PlannerAssignment.find({
      plannerUserId: req.user._id,
      status: 'ACTIVE',
    })
      .populate({
        path: 'weddingId',
        populate: { path: 'coupleUserId', select: 'name email phone' },
      })
      .lean();

    const weddingIds = assignments.map((a) => a.weddingId?._id).filter(Boolean);

    const [events, tasks, bookings, expenses] = await Promise.all([
      Event.find({ weddingId: { $in: weddingIds } }).sort({ date: 1 }).lean(),
      Task.find({ weddingId: { $in: weddingIds } }).sort({ dueDate: 1 }).lean(),
      Booking.find({ weddingId: { $in: weddingIds } })
        .populate('vendorId', 'businessName category city')
        .lean(),
      Expense.find({ weddingId: { $in: weddingIds } }).lean(),
    ]);

    const projects = assignments
      .filter((a) => a.weddingId)
      .map((a) => {
        const wId = a.weddingId._id.toString();
        const wTasks = tasks.filter((t) => t.weddingId.toString() === wId);
        const completedTasks = wTasks.filter((t) => t.status === TASK_STATUS.COMPLETED).length;
        const progress = wTasks.length ? Math.round((completedTasks / wTasks.length) * 100) : 0;
        const wExpenses = expenses.filter((e) => e.weddingId.toString() === wId);
        const totalPaid = wExpenses.reduce((s, e) => s + (e.paidAmount || 0), 0);

        return {
          assignmentId: a._id,
          permissions: a.permissions,
          wedding: a.weddingId,
          metrics: {
            eventsCount: events.filter((e) => e.weddingId.toString() === wId).length,
            totalTasks: wTasks.length,
            completedTasks,
            progressPercent: progress,
            bookingsCount: bookings.filter((b) => b.weddingId.toString() === wId).length,
            budgetSpent: a.permissions?.viewBudget ? totalPaid : null,
          },
        };
      });

    res.status(200).json(
      new ApiResponse(200, {
        projects,
        upcomingEvents: events.slice(0, 10),
        pendingTasks: tasks.filter((t) => t.status !== TASK_STATUS.COMPLETED).slice(0, 12),
      })
    );
  })
);

router.get(
  '/weddings/:weddingId',
  asyncHandler(async (req, res) => {
    const assignment = await PlannerAssignment.findOne({
      weddingId: req.params.weddingId,
      plannerUserId: req.user._id,
      status: 'ACTIVE',
    });
    if (!assignment && req.user.role !== ROLES.ADMIN) {
      throw new ApiError(403, 'You are not assigned to this wedding');
    }

    const wedding = await Wedding.findById(req.params.weddingId).populate(
      'coupleUserId',
      'name email phone'
    );
    if (!wedding) throw new ApiError(404, 'Wedding not found');

    const [events, tasks, bookings] = await Promise.all([
      Event.find({ weddingId: wedding._id }).sort({ date: 1 }),
      Task.find({ weddingId: wedding._id }).sort({ dueDate: 1 }),
      Booking.find({ weddingId: wedding._id }).populate('vendorId', 'businessName category city'),
    ]);

    res.status(200).json(
      new ApiResponse(200, {
        wedding,
        permissions: assignment?.permissions || {},
        events,
        tasks,
        bookings,
      })
    );
  })
);

module.exports = router;
