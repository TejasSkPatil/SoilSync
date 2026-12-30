import { z } from 'zod';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from './services/password.service.js';

const passwordSchema = z
  .string()
  .min(MIN_PASSWORD_LENGTH, `Password must be at least ${MIN_PASSWORD_LENGTH} characters.`)
  .max(MAX_PASSWORD_LENGTH, `Password cannot exceed ${MAX_PASSWORD_LENGTH} characters.`);

export const registerSchema = z.object({
  displayName: z.string().trim().min(1, 'Full name is required.').max(80),
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  password: passwordSchema,
  privacyConsent: z.literal(true, {
    errorMap: () => ({ message: 'Please acknowledge the privacy policy.' }),
  }),
});

export const loginSchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(254),
  password: z.string().min(1, 'Password is required.').max(MAX_PASSWORD_LENGTH),
  rememberMe: z.boolean().optional().default(false),
});

export const googleAuthSchema = z.object({
  idToken: z.string().min(10, 'Google identity token is required.'),
  rememberMe: z.boolean().optional().default(false),
});

export const verifyEmailSchema = z.object({
  token: z.string().min(16, 'Verification token is invalid.'),
});

export const emailOnlySchema = z.object({
  email: z.string().trim().email('Please enter a valid email address.').max(254),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(16, 'Reset token is invalid.'),
  newPassword: passwordSchema,
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1).max(MAX_PASSWORD_LENGTH),
  newPassword: passwordSchema,
});
