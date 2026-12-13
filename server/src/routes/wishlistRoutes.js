const express = require('express');
const { z } = require('zod');
const Wishlist = require('../models/Wishlist');
const Vendor = require('../models/Vendor');
const ApiError = require('../utils/ApiError');
const ApiResponse = require('../utils/ApiResponse');
const asyncHandler = require('../utils/asyncHandler');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { ROLES } = require('../utils/constants');

const router = express.Router();

const addSchema = z.object({
  vendorId: z.string().min(10),
  notes: z.string().trim().max(300).optional().default(''),
});

router.use(protect, authorize(ROLES.COUPLE, ROLES.PLANNER));

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await Wishlist.find({ userId: req.user._id })
      .populate('vendorId')
      .sort({ createdAt: -1 });
    res.status(200).json(new ApiResponse(200, { wishlist: items }));
  })
);

router.post(
  '/',
  validate(addSchema),
  asyncHandler(async (req, res) => {
    const vendor = await Vendor.findById(req.body.vendorId);
    if (!vendor) throw new ApiError(404, 'Vendor not found');
    const item = await Wishlist.findOneAndUpdate(
      { userId: req.user._id, vendorId: vendor._id },
      { userId: req.user._id, vendorId: vendor._id, notes: req.body.notes },
      { upsert: true, new: true }
    ).populate('vendorId');
    res.status(201).json(new ApiResponse(201, { item }, 'Vendor saved to wishlist'));
  })
);

router.delete(
  '/:vendorId',
  asyncHandler(async (req, res) => {
    await Wishlist.findOneAndDelete({ userId: req.user._id, vendorId: req.params.vendorId });
    res.status(200).json(new ApiResponse(200, null, 'Vendor removed from wishlist'));
  })
);

module.exports = router;
