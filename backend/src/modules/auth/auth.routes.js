import { Router } from 'express';
import { validateRequest } from '../../middleware/validate-request.js';
import {
  attachOwnership,
  requireAuth,
  requireCsrfProtection,
} from '../ownership/ownership.middleware.js';
import {
  changePasswordController,
  forgotPasswordController,
  googleLoginController,
  linkGoogleController,
  listSessionsController,
  loginController,
  logoutAllController,
  logoutController,
  meController,
  registerController,
  resendVerificationController,
  resetPasswordController,
  revokeSessionController,
  unlinkGoogleController,
  verifyEmailController,
} from './auth.controller.js';
import {
  changePasswordSchema,
  emailOnlySchema,
  googleAuthSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from './auth.validation.js';

const router = Router();

router.get('/me', attachOwnership({ createIfMissing: false, required: false }), meController);

router.post(
  '/register',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  validateRequest(registerSchema),
  registerController
);

router.post(
  '/login',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  validateRequest(loginSchema),
  loginController
);

router.post(
  '/google',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  validateRequest(googleAuthSchema),
  googleLoginController
);

router.post('/logout', requireCsrfProtection, logoutController);

router.post(
  '/logout-all',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  requireAuth,
  logoutAllController
);

router.post(
  '/verify-email',
  requireCsrfProtection,
  validateRequest(verifyEmailSchema),
  verifyEmailController
);

router.post(
  '/resend-verification',
  requireCsrfProtection,
  validateRequest(emailOnlySchema),
  resendVerificationController
);

router.post(
  '/forgot-password',
  requireCsrfProtection,
  validateRequest(emailOnlySchema),
  forgotPasswordController
);

router.post(
  '/reset-password',
  requireCsrfProtection,
  validateRequest(resetPasswordSchema),
  resetPasswordController
);

router.post(
  '/change-password',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  requireAuth,
  validateRequest(changePasswordSchema),
  changePasswordController
);

router.get(
  '/sessions',
  attachOwnership({ createIfMissing: false, required: false }),
  requireAuth,
  listSessionsController
);

router.delete(
  '/sessions/:sessionReference',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  requireAuth,
  revokeSessionController
);

router.post(
  '/google/link',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  requireAuth,
  validateRequest(googleAuthSchema),
  linkGoogleController
);

router.post(
  '/google/unlink',
  requireCsrfProtection,
  attachOwnership({ createIfMissing: false, required: false }),
  requireAuth,
  unlinkGoogleController
);

export default router;
