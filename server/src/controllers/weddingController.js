const Wedding = require('../models/Wedding');
const Budget = require('../models/Budget');
const Expense = require('../models/Expense');
const Guest = require('../models/Guest');
const Booking = require('../models/Booking');
const Event = require('../models/Event');
const Task = require('../models/Task');
const Invitation = require('../models/Invitation');
const Notification = require('../models/Notification');
const PlannerAssignment = require('../models/PlannerAssignment');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { generateCode, generateUniqueSlug } = require('../utils/slugify');
const { resolveAuthorizedWedding } = require('../services/accessService');
const { uploadBufferToStorage, deleteFromStorage } = require('../middleware/uploadMiddleware');
const { ROLES, BOOKING_STATUS, RSVP_STATUS, TASK_STATUS } = require('../utils/constants');

const getMyWedding = asyncHandler(async (req, res) => {
  const wedding = await Wedding.findOne({ coupleUserId: req.user._id });
  if (!wedding) {
    return res.status(200).json(new ApiResponse(200, { wedding: null }, 'Wedding profile not created yet'));
  }
  const planners = await PlannerAssignment.find({ weddingId: wedding._id, status: 'ACTIVE' })
    .populate('plannerUserId', 'name email phone')
    .lean();
  res.status(200).json(new ApiResponse(200, { wedding, planners }));
});

const upsertMyWedding = asyncHandler(async (req, res) => {
  let wedding = await Wedding.findOne({ coupleUserId: req.user._id });

  if (!wedding) {
    const slug = generateUniqueSlug(`${req.body.partnerOneName}-and-${req.body.partnerTwoName}`);
    wedding = await Wedding.create({
      ...req.body,
      coupleUserId: req.user._id,
      uniqueCode: generateCode('WED'),
      slug,
    });

    // Initialize linked Budget and Invitation records
    await Promise.all([
      Budget.create({
        weddingId: wedding._id,
        totalBudget: wedding.totalBudget,
      }),
      Invitation.create({
        weddingId: wedding._id,
        slug,
        venueAddress: [wedding.venueName, wedding.city].filter(Boolean).join(', '),
      }),
    ]);

    req.user.onboardingCompleted = true;
    await req.user.save();

    return res.status(201).json(new ApiResponse(201, { wedding }, 'Wedding profile created'));
  }

  Object.assign(wedding, req.body);
  await wedding.save();

  await Budget.findOneAndUpdate(
    { weddingId: wedding._id },
    { totalBudget: wedding.totalBudget },
    { upsert: true }
  );

  res.status(200).json(new ApiResponse(200, { wedding }, 'Wedding profile updated'));
});

const uploadWeddingCover = asyncHandler(async (req, res) => {
  const { wedding } = await resolveAuthorizedWedding(req.user, req.query.weddingId);
  const uploaded = await uploadBufferToStorage(req.file, 'wedora/weddings');
  if (wedding.coverImage?.publicId) {
    await deleteFromStorage(wedding.coverImage.publicId);
  }
  wedding.coverImage = uploaded;
  await wedding.save();
  res.status(200).json(new ApiResponse(200, { coverImage: wedding.coverImage }, 'Wedding cover updated'));
});

const getCoupleDashboard = asyncHandler(async (req, res) => {
  const wedding = await Wedding.findOne({ coupleUserId: req.user._id }).lean();
  if (!wedding) {
    return res.status(200).json(
      new ApiResponse(200, {
        hasWedding: false,
        wedding: null,
      })
    );
  }

  const [
    budgetDoc,
    expenses,
    guests,
    bookings,
    upcomingEvents,
    pendingTasks,
    notifications,
  ] = await Promise.all([
    Budget.findOne({ weddingId: wedding._id }).lean(),
    Expense.find({ weddingId: wedding._id }).lean(),
    Guest.find({ weddingId: wedding._id }).lean(),
    Booking.find({ weddingId: wedding._id })
      .populate('vendorId', 'businessName category city coverImage')
      .sort({ createdAt: -1 })
      .lean(),
    Event.find({ weddingId: wedding._id }).sort({ date: 1 }).limit(5).lean(),
    Task.find({ weddingId: wedding._id, status: { $ne: TASK_STATUS.COMPLETED } })
      .sort({ dueDate: 1, priority: -1 })
      .limit(6)
      .lean(),
    Notification.find({ recipientId: req.user._id }).sort({ createdAt: -1 }).limit(6).lean(),
  ]);

  const totalBudget = budgetDoc?.totalBudget ?? wedding.totalBudget ?? 0;
  const amountSpent = expenses.reduce((sum, e) => sum + (e.paidAmount || 0), 0);
  const pendingExpenseAmount = expenses.reduce((sum, e) => sum + (e.pendingAmount || 0), 0);
  const remainingBudget = Math.max(0, totalBudget - amountSpent);

  const totalGuests = guests.length;
  const confirmedGuests = guests.filter((g) => g.rsvpStatus === RSVP_STATUS.ACCEPTED).length;
  const pendingGuests = guests.filter((g) => g.rsvpStatus === RSVP_STATUS.PENDING).length;

  const confirmedBookingsCount = bookings.filter(
    (b) => b.status === BOOKING_STATUS.CONFIRMED || b.status === BOOKING_STATUS.COMPLETED
  ).length;
  const pendingBookingsCount = bookings.filter((b) => b.status === BOOKING_STATUS.PENDING).length;

  const daysRemaining = Math.max(
    0,
    Math.ceil((new Date(wedding.weddingDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );

  res.status(200).json(
    new ApiResponse(200, {
      hasWedding: true,
      wedding,
      metrics: {
        daysRemaining,
        totalBudget,
        amountSpent,
        pendingExpenseAmount,
        remainingBudget,
        totalGuests,
        confirmedGuests,
        pendingGuests,
        totalBookings: bookings.length,
        confirmedBookingsCount,
        pendingBookingsCount,
      },
      upcomingEvents,
      pendingTasks,
      recentBookings: bookings.slice(0, 5),
      recentActivity: notifications,
    })
  );
});

const assignPlanner = asyncHandler(async (req, res) => {
  const { wedding } = await resolveAuthorizedWedding(req.user, req.params.weddingId);
  if (req.user.role !== ROLES.COUPLE && req.user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'Only the couple or admin can assign planners');
  }

  const planner = await User.findOne({ email: req.body.plannerEmail, role: ROLES.PLANNER });
  if (!planner) {
    throw new ApiError(404, 'No Wedding Planner account found with that email');
  }

  const assignment = await PlannerAssignment.findOneAndUpdate(
    { weddingId: wedding._id, plannerUserId: planner._id },
    {
      weddingId: wedding._id,
      plannerUserId: planner._id,
      assignedBy: req.user._id,
      status: 'ACTIVE',
      permissions: req.body.permissions || {
        manageTasks: true,
        manageEvents: true,
        coordinateVendors: true,
        viewBudget: true,
      },
      notes: req.body.notes || '',
    },
    { upsert: true, new: true }
  ).populate('plannerUserId', 'name email phone');

  res.status(201).json(new ApiResponse(201, { assignment }, 'Wedding planner assigned'));
});

const revokePlanner = asyncHandler(async (req, res) => {
  const { wedding } = await resolveAuthorizedWedding(req.user, req.params.weddingId);
  if (req.user.role !== ROLES.COUPLE && req.user.role !== ROLES.ADMIN) {
    throw new ApiError(403, 'Only the couple or admin can remove planners');
  }
  await PlannerAssignment.findOneAndUpdate(
    { weddingId: wedding._id, plannerUserId: req.params.plannerUserId },
    { status: 'REVOKED' }
  );
  res.status(200).json(new ApiResponse(200, null, 'Planner access revoked'));
});

module.exports = {
  getMyWedding,
  upsertMyWedding,
  uploadWeddingCover,
  getCoupleDashboard,
  assignPlanner,
  revokePlanner,
};
