const Wedding = require('../models/Wedding');
const PlannerAssignment = require('../models/PlannerAssignment');
const ApiError = require('../utils/ApiError');
const { ROLES } = require('../utils/constants');

/**
 * Resolves and authorizes access to a Wedding for Couples, assigned Planners, or Admins.
 * If weddingId is omitted and user is a COUPLE, resolves the couple's own wedding.
 */
const resolveAuthorizedWedding = async (user, weddingId = null, requiredPermission = null) => {
  if (!user) {
    throw new ApiError(401, 'Authentication required');
  }

  let wedding = null;

  if (weddingId) {
    wedding = await Wedding.findById(weddingId);
  } else if (user.role === ROLES.COUPLE) {
    wedding = await Wedding.findOne({ coupleUserId: user._id });
  } else if (user.role === ROLES.PLANNER) {
    const firstAssignment = await PlannerAssignment.findOne({
      plannerUserId: user._id,
      status: 'ACTIVE',
    }).sort({ createdAt: -1 });
    if (firstAssignment) {
      wedding = await Wedding.findById(firstAssignment.weddingId);
    }
  }

  if (!wedding) {
    throw new ApiError(404, 'Wedding profile not found. Please create or select a wedding.');
  }

  if (user.role === ROLES.ADMIN) {
    return { wedding, roleContext: 'ADMIN' };
  }

  if (user.role === ROLES.COUPLE) {
    if (wedding.coupleUserId.toString() !== user._id.toString()) {
      throw new ApiError(403, 'You do not have permission to access this wedding.');
    }
    return { wedding, roleContext: 'OWNER' };
  }

  if (user.role === ROLES.PLANNER) {
    const assignment = await PlannerAssignment.findOne({
      weddingId: wedding._id,
      plannerUserId: user._id,
      status: 'ACTIVE',
    });
    if (!assignment) {
      throw new ApiError(403, 'You are not assigned to this wedding.');
    }
    if (requiredPermission && !assignment.permissions?.[requiredPermission]) {
      throw new ApiError(403, `Planner lacks permission: ${requiredPermission}`);
    }
    return { wedding, roleContext: 'PLANNER', assignment };
  }

  throw new ApiError(403, 'Access denied to wedding resources.');
};

module.exports = { resolveAuthorizedWedding };
