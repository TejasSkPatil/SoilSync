import { Router } from 'express';
import { asyncHandler, sendSuccess } from '../../shared/index.js';
import { attachOwnership, requireAuth } from '../ownership/ownership.middleware.js';
import { getDashboardSummary } from './dashboard.service.js';

const router = Router();

router.get(
  '/summary',
  attachOwnership({ createIfMissing: false, required: false }),
  requireAuth,
  asyncHandler(async (req, res) => {
    const summary = await getDashboardSummary(req.authUser.userId);
    return sendSuccess(res, summary);
  })
);

export default router;
