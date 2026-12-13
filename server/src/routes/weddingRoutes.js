const express = require('express');
const weddingController = require('../controllers/weddingController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const { uploadImage } = require('../middleware/uploadMiddleware');
const { ROLES } = require('../utils/constants');
const { weddingSchema, assignPlannerSchema } = require('../validators/weddingValidator');

const router = express.Router();

router.use(protect);

router.get('/me', authorize(ROLES.COUPLE), weddingController.getMyWedding);
router.put(
  '/me',
  authorize(ROLES.COUPLE),
  validate(weddingSchema),
  weddingController.upsertMyWedding
);
router.post(
  '/me/cover',
  authorize(ROLES.COUPLE),
  uploadImage.single('image'),
  weddingController.uploadWeddingCover
);
router.get('/dashboard', authorize(ROLES.COUPLE), weddingController.getCoupleDashboard);
router.post(
  '/:weddingId/planners',
  authorize(ROLES.COUPLE, ROLES.ADMIN),
  validate(assignPlannerSchema),
  weddingController.assignPlanner
);
router.delete(
  '/:weddingId/planners/:plannerUserId',
  authorize(ROLES.COUPLE, ROLES.ADMIN),
  weddingController.revokePlanner
);

module.exports = router;
