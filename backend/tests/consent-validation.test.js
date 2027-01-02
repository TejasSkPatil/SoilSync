import { expect, it } from 'vitest';
import { registerSchema } from '../src/modules/auth/auth.validation.js';
import { createReportSchema } from '../src/modules/reports/report.validation.js';

it.each([false, undefined, 'true'])('rejects invalid consent (%s) with actionable messages', value => {
  const registration = registerSchema.safeParse({ privacyConsent: value });
  const report = createReportSchema.safeParse({ saveConsent: value });
  expect(registration.error.issues).toContainEqual(expect.objectContaining({
    path: ['privacyConsent'], message: 'Please acknowledge the privacy policy.',
  }));
  expect(report.error.issues).toContainEqual(expect.objectContaining({
    path: ['saveConsent'], message: 'Explicit save consent is required to store this report.',
  }));
});
