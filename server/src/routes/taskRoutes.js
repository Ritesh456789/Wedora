const express = require('express');
const { z } = require('zod');
const Task = require('../models/Task');
const PlannerAssignment = require('../models/PlannerAssignment');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { resolveAuthorizedWedding } = require('../services/accessService');
const { createNotification } = require('../services/notificationService');
const { TASK_STATUS, TASK_PRIORITY, ROLES } = require('../utils/constants');

const router = express.Router();

const taskSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().trim().max(800).optional().default(''),
  eventId: z.string().nullable().optional().default(null),
  dueDate: z.coerce.date().nullable().optional().default(null),
  priority: z.enum(Object.values(TASK_PRIORITY)).default(TASK_PRIORITY.MEDIUM),
  status: z.enum(Object.values(TASK_STATUS)).default(TASK_STATUS.TODO),
  assignedTo: z.string().nullable().optional().default(null),
});

router.use(protect, authorize(ROLES.COUPLE, ROLES.PLANNER, ROLES.ADMIN));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageTasks'
    );
    const { status, eventId, priority } = req.query;
    const filter = { weddingId: wedding._id };
    if (status) filter.status = status;
    if (eventId) filter.eventId = eventId;
    if (priority) filter.priority = priority;

    const tasks = await Task.find(filter)
      .populate('eventId', 'title eventType date')
      .populate('assignedTo', 'name email role')
      .sort({ status: 1, dueDate: 1, createdAt: -1 })
      .lean();

    res.status(200).json(new ApiResponse(200, { tasks }));
  })
);

router.post(
  '/',
  validate(taskSchema),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageTasks'
    );

    if (req.body.assignedTo) {
      const isCouple = req.body.assignedTo === wedding.coupleUserId.toString();
      const isAssignedPlanner = await PlannerAssignment.exists({
        weddingId: wedding._id,
        plannerUserId: req.body.assignedTo,
        status: 'ACTIVE',
      });
      if (!isCouple && !isAssignedPlanner) {
        throw new ApiError(400, 'Assignee must be the couple or an authorized planner for this wedding');
      }
    }

    const task = await Task.create({
      ...req.body,
      weddingId: wedding._id,
      createdBy: req.user._id,
    });

    if (task.assignedTo && task.assignedTo.toString() !== req.user._id.toString()) {
      await createNotification({
        recipientId: task.assignedTo,
        type: 'TASK_ASSIGNED',
        title: 'New Wedding Task Assigned',
        message: `Task "${task.title}" has been assigned to you.`,
        link: '/planner/tasks',
      });
    }

    res.status(201).json(new ApiResponse(201, { task }, 'Task created'));
  })
);

router.patch(
  '/:taskId',
  validate(taskSchema.partial()),
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageTasks'
    );
    const task = await Task.findOneAndUpdate(
      { _id: req.params.taskId, weddingId: wedding._id },
      req.body,
      { new: true, runValidators: true }
    );
    if (!task) throw new ApiError(404, 'Task not found');
    res.status(200).json(new ApiResponse(200, { task }, 'Task updated'));
  })
);

router.delete(
  '/:taskId',
  asyncHandler(async (req, res) => {
    const { wedding } = await resolveAuthorizedWedding(
      req.user,
      req.query.weddingId,
      'manageTasks'
    );
    const deleted = await Task.findOneAndDelete({
      _id: req.params.taskId,
      weddingId: wedding._id,
    });
    if (!deleted) throw new ApiError(404, 'Task not found');
    res.status(200).json(new ApiResponse(200, null, 'Task deleted'));
  })
);

module.exports = router;
