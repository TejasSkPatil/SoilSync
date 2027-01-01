import { Router } from 'express';
import { z } from 'zod';
import { envConfig } from '../../config/index.js';
import { validateRequest } from '../../middleware/validate-request.js';
import { asyncHandler, sendSuccess } from '../../shared/index.js';
import { buildClearAuthCookieOptions } from '../auth/services/session.service.js';
import {
  attachOwnership,
  requireAuth,
  requireCsrfProtection,
} from '../ownership/ownership.middleware.js';
import {
  deleteUserAccountById,
  getUserProfileById,
  updateUserProfileById,
} from './user.service.js';

const router = Router();

const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(1).max(80).optional(),
    state: z.string().trim().max(80).nullable().optional(),
    district: z.string().trim().max(80).nullable().optional(),
    preferredAreaUnit: z.enum(['acre', 'hectare']).optional(),
    preferredLanguage: z.enum(['en', 'hi', 'mr']).optional(),
    primaryCrops: z.array(z.string().trim().min(1).max(40)).max(10).optional(),
    emailNotifications: z.boolean().optional(),
  })
  .strict();

const deleteAccountSchema = z.object({
  password: z.string().max(128).optional(),
  confirmationText: z.string().trim(),
});

router.use(attachOwnership({ createIfMissing: false, required: false }), requireAuth);

router.get(
  '/me',
  asyncHandler(async (req, res) => {
    const user = await getUserProfileById(req.authUser.userId);
    return sendSuccess(res, { user });
  })
);

router.patch(
  '/me',
  requireCsrfProtection,
  validateRequest(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const user = await updateUserProfileById(req.authUser.userId, req.body);
    return sendSuccess(res, { user });
  })
);

router.patch(
  '/me/preferences',
  requireCsrfProtection,
  validateRequest(updateProfileSchema),
  asyncHandler(async (req, res) => {
    const user = await updateUserProfileById(req.authUser.userId, req.body);
    return sendSuccess(res, { user });
  })
);

router.delete(
  '/me',
  requireCsrfProtection,
  validateRequest(deleteAccountSchema),
  asyncHandler(async (req, res) => {
    const result = await deleteUserAccountById({
      userId: req.authUser.userId,
      password: req.body.password,
      confirmationText: req.body.confirmationText,
    });
    res.clearCookie(envConfig.authCookieName, buildClearAuthCookieOptions());
    return sendSuccess(res, result);
  })
);

export default router;
