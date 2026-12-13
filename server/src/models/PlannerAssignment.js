const mongoose = require('mongoose');

const plannerAssignmentSchema = new mongoose.Schema(
  {
    weddingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Wedding',
      required: true,
      index: true,
    },
    plannerUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    assignedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    status: {
      type: String,
      enum: ['ACTIVE', 'COMPLETED', 'REVOKED'],
      default: 'ACTIVE',
      index: true,
    },
    permissions: {
      manageTasks: { type: Boolean, default: true },
      manageEvents: { type: Boolean, default: true },
      coordinateVendors: { type: Boolean, default: true },
      viewBudget: { type: Boolean, default: true },
    },
    notes: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
  },
  { timestamps: true }
);

plannerAssignmentSchema.index({ weddingId: 1, plannerUserId: 1 }, { unique: true });

module.exports = mongoose.model('PlannerAssignment', plannerAssignmentSchema);
