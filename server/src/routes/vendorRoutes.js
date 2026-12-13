const express = require('express');
const vendorController = require('../controllers/vendorController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { uploadImage } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../utils/constants');
const {
  vendorProfileSchema,
  packageSchema,
  availabilitySchema,
} = require('../validators/vendorValidator');

const router = express.Router();

// Public marketplace routes
router.get('/categories', vendorController.listCategories);
router.get('/', vendorController.listVendors);

// Vendor-only self-management routes (placed before /:idOrSlug)
router.get('/me/profile', protect, authorize(ROLES.VENDOR), vendorController.getMyProfile);
router.put(
  '/me/profile',
  protect,
  authorize(ROLES.VENDOR),
  validate(vendorProfileSchema),
  vendorController.upsertMyProfile
);
router.post(
  '/me/cover',
  protect,
  authorize(ROLES.VENDOR),
  uploadImage.single('image'),
  vendorController.uploadCoverImage
);
router.post(
  '/me/portfolio',
  protect,
  authorize(ROLES.VENDOR),
  uploadImage.single('image'),
  vendorController.uploadPortfolioImage
);
router.delete(
  '/me/portfolio/:imageId',
  protect,
  authorize(ROLES.VENDOR),
  vendorController.deletePortfolioImage
);
router.get('/me/packages', protect, authorize(ROLES.VENDOR), vendorController.listMyPackages);
router.post(
  '/me/packages',
  protect,
  authorize(ROLES.VENDOR),
  validate(packageSchema),
  vendorController.createPackage
);
router.patch(
  '/me/packages/:packageId',
  protect,
  authorize(ROLES.VENDOR),
  validate(packageSchema.partial()),
  vendorController.updatePackage
);
router.delete(
  '/me/packages/:packageId',
  protect,
  authorize(ROLES.VENDOR),
  vendorController.deletePackage
);
router.get('/me/availability', protect, authorize(ROLES.VENDOR), vendorController.getMyAvailability);
router.put(
  '/me/availability',
  protect,
  authorize(ROLES.VENDOR),
  validate(availabilitySchema),
  vendorController.upsertAvailability
);
router.get('/me/analytics', protect, authorize(ROLES.VENDOR), vendorController.getMyAnalytics);

// Public vendor detail
router.get('/:idOrSlug', vendorController.getVendorDetail);

module.exports = router;
