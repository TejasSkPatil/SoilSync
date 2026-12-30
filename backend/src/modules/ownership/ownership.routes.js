import { Router } from 'express';
import { asyncHandler, sendSuccess } from '../../shared/index.js';
import {
  getEligibleGuestReports,
  migrateGuestReportsToUser,
} from './guest-migration.service.js';
import {
  attachOwnership,
  requireAuth,
  requireCsrfProtection,
} from './ownership.middleware.js';

const router = Router();

router.use(attachOwnership({ createIfMissing: false, required: false }), requireAuth);

router.get(
  '/guest-reports',
  asyncHandler(async (req, res) => {
    const data = await getEligibleGuestReports({
      guestOwnerId: req.guestOwner?.ownerId,
    });
    return sendSuccess(res, data);
  })
);

router.post(
  '/import-guest-reports',
  requireCsrfProtection,
  asyncHandler(async (req, res) => {
    const data = await migrateGuestReportsToUser({
      guestOwnerId: req.guestOwner?.ownerId,
      userId: req.authUser.userId,
    });
    return sendSuccess(res, data);
  })
);

export default router;
