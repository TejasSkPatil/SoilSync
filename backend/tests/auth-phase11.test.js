import './fixtures/mock-field-plan.js';
import { createSingleUseToken } from '../src/modules/auth/services/token.service.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import {
  clearCapturedTestEmails,
  getCapturedTestEmails,
} from '../src/integrations/email/email.service.js';
import { AuthSessionModel } from '../src/modules/auth/models/auth-session.model.js';
import { VerificationTokenModel } from '../src/modules/auth/models/verification-token.model.js';
import { loginFarmerWithGoogle } from '../src/modules/auth/auth.service.js';
import { AnonymousSessionModel } from '../src/modules/ownership/models/anonymous-session.model.js';
import { clearEphemeralSessionsForTest } from '../src/modules/ownership/ownership.service.js';
import { AnalysisHandleModel } from '../src/modules/reports/models/analysis-handle.model.js';
import { ReportModel } from '../src/modules/reports/models/report.model.js';
import { clearMemoryHandlesForTest } from '../src/modules/reports/services/analysis-handle.service.js';
import { UserModel } from '../src/modules/users/user.model.js';

const TEST_MONGO_PORT = 27100;
const TEST_DB_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'soilsync-auth-test-'));
let mongodProc = null;

function extractTokenFromEmail(emailObj) {
  const match = emailObj.text.match(/token=([^\s]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

async function waitForMongoReady(uri, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      await mongoose.connect(uri, { serverSelectionTimeoutMS: 1000 });
      await mongoose.connection.db.admin().ping();
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 300));
    }
  }
  throw new Error('Timed out waiting for isolated auth mongod');
}

describe('Phase 11: Authentication, Guest Migration, Cross-Device Access & Account Deletion', () => {
  beforeAll(async () => {
    const externalUri = process.env.MONGODB_TEST_URI;
    if (externalUri) {
      await waitForMongoReady(externalUri);
    } else {
      mongodProc = spawn('mongod', [
        '--dbpath',
        TEST_DB_DIR,
        '--port',
        String(TEST_MONGO_PORT),
        '--bind_ip',
        '127.0.0.1',
        '--noauth',
        '--quiet',
      ]);
      await waitForMongoReady(`mongodb://127.0.0.1:${TEST_MONGO_PORT}/soilsync_auth_test`);
    }

    await Promise.all([
      UserModel.init(),
      AuthSessionModel.init(),
      VerificationTokenModel.init(),
      ReportModel.init(),
      AnonymousSessionModel.init(),
      AnalysisHandleModel.init(),
    ]);
  }, 30000);

  beforeEach(async () => {
    clearCapturedTestEmails();
    clearEphemeralSessionsForTest();
    clearMemoryHandlesForTest();
    await Promise.all([
      UserModel.deleteMany({}),
      AuthSessionModel.deleteMany({}),
      VerificationTokenModel.deleteMany({}),
      ReportModel.deleteMany({}),
      AnonymousSessionModel.deleteMany({}),
      AnalysisHandleModel.deleteMany({}),
    ]);
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (mongodProc) {
      mongodProc.kill('SIGTERM');
      await new Promise((resolve) => mongodProc.once('exit', resolve));
    }
    fs.rmSync(TEST_DB_DIR, { recursive: true, force: true });
  });

  it('registers with Argon2id, starts a session without email verification, restores /auth/me, and protects credentials', async () => {
    const agent = request.agent(app);

    const regRes = await agent
      .post('/api/auth/register')
      .set('X-SoilSync-Request', '1')
      .send({
        displayName: 'Ramesh Patil',
        email: 'Ramesh.Patil@Example.com',
        password: 'StrongFarmerPassphrase!2026',
        privacyConsent: true,
      });

    expect(regRes.status).toBe(201);
    expect(regRes.body.data.emailDelivered).toBe(false);
    expect(regRes.body.data.user.email).toBe('Ramesh.Patil@Example.com');
    expect(regRes.body.data.user.passwordHash).toBeUndefined();

    expect(regRes.body.data.authenticated).toBe(true);
    expect(regRes.body.data.requiresEmailVerification).toBe(false);
    expect(regRes.body.data.user.emailVerified).toBe(false);
    expect(regRes.headers['set-cookie'].join(' ')).toMatch(/soilsync_auth=.*HttpOnly/i);
    expect(getCapturedTestEmails()).toHaveLength(0);
    expect(await VerificationTokenModel.countDocuments()).toBe(0);
    const session = await agent.get('/api/auth/me').expect(200);
    expect(session.body.data.user.id).toBe(regRes.body.data.user.id);
    await agent.post('/api/auth/logout').set('X-SoilSync-Request', '1').expect(200);

    // Wrong password returns generic error
    const badLogin = await agent
      .post('/api/auth/login')
      .set('X-SoilSync-Request', '1')
      .send({ email: 'ramesh.patil@example.com', password: 'WrongPassword123' });
    expect(badLogin.status).toBe(401);
    expect(badLogin.body.error.code).toBe('INVALID_CREDENTIALS');

    // Valid login sets HTTP-only cookie and /api/auth/me restores user
    const loginRes = await agent
      .post('/api/auth/login')
      .set('X-SoilSync-Request', '1')
      .send({
        email: 'ramesh.patil@example.com',
        password: 'StrongFarmerPassphrase!2026',
        rememberMe: true,
      });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.authenticated).toBe(true);

    const meRes = await agent.get('/api/auth/me');
    expect(meRes.status).toBe(200);
    expect(meRes.body.data.authenticated).toBe(true);
    expect(meRes.body.data.user.displayName).toBe('Ramesh Patil');
    expect(meRes.body.data.user.emailVerified).toBe(false);

    // Previously issued optional verification links remain single-use.
    const { rawToken: token } = await createSingleUseToken({
      userId: regRes.body.data.user.id, purpose: 'verify_email', ttlSeconds: 600,
    });
    const verifyRes = await agent
      .post('/api/auth/verify-email')
      .set('X-SoilSync-Request', '1')
      .send({ token });
    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.verified).toBe(true);

    // Reusing verification token fails
    const reuseRes = await agent
      .post('/api/auth/verify-email')
      .set('X-SoilSync-Request', '1')
      .send({ token });
    expect(reuseRes.status).toBe(400);
  });

  it('migrates guest reports after login, supports cross-device access, and isolates independent accounts', async () => {
    const guestAgent = request.agent(app);

    // 1. Save a guest report before signing in
    const genRes = await guestAgent
      .post('/api/recommendations/generate')
      .send({
        farmingContext: {
          crop: { type: 'maize', stage: 'pre_sowing' },
          farm: {
            area: { value: 2, unit: 'acres' },
            location: { state: 'Maharashtra', district: 'Pune' },
            season: 'kharif',
          },
          irrigation: { method: 'drip', waterAvailability: 'adequate' },
          soil: {
            selectedSampleIndex: 1,
            verifiedParameters: [{ key: 'ph', value: 6.8, unit: 'pH' }],
          },
        },
      });
    expect(genRes.status).toBe(200);

    const saveGuest = await guestAgent
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({
        analysisId: genRes.body.data.analysisId,
        title: 'Guest Saved Maize Report',
        saveConsent: true,
      });
    expect(saveGuest.status).toBe(201);
    const reportId = saveGuest.body.data.reportId;

    // 2. Register Farmer A on guestAgent
    const registration = await guestAgent
      .post('/api/auth/register')
      .set('X-SoilSync-Request', '1')
      .send({
        displayName: 'Farmer A',
        email: 'farmera@example.com',
        password: 'FarmerAPassword2026!',
        privacyConsent: true,
      });
    expect(registration.status).toBe(201);
    expect(registration.body.data.guestReportsCount).toBe(1);
    const loginA = await guestAgent
      .post('/api/auth/login')
      .set('X-SoilSync-Request', '1')
      .send({ email: 'farmera@example.com', password: 'FarmerAPassword2026!' });
    expect(loginA.status).toBe(200);
    expect(loginA.body.data.guestReportsCount).toBe(1);

    // 3. Migrate guest report into Farmer A's account
    const migrateRes = await guestAgent
      .post('/api/ownership/import-guest-reports')
      .set('X-SoilSync-Request', '1')
      .send({});
    expect(migrateRes.status).toBe(200);
    expect(migrateRes.body.data.migratedCount).toBe(1);

    // 4. Cross-device access: fresh browser agentB logs into Farmer A and reads the report + dashboard
    const deviceB = request.agent(app);
    await deviceB
      .post('/api/auth/login')
      .set('X-SoilSync-Request', '1')
      .send({ email: 'farmera@example.com', password: 'FarmerAPassword2026!' });

    const detailB = await deviceB.get(`/api/reports/${reportId}`);
    expect(detailB.status).toBe(200);
    expect(detailB.body.data.title).toBe('Guest Saved Maize Report');

    const dashB = await deviceB.get('/api/dashboard/summary');
    expect(dashB.status).toBe(200);
    expect(dashB.body.data.statistics.totalReports).toBe(1);

    // 5. Independent Farmer B cannot access Farmer A's report
    const farmerBAgent = request.agent(app);
    await farmerBAgent
      .post('/api/auth/register')
      .set('X-SoilSync-Request', '1')
      .send({
        displayName: 'Farmer B',
        email: 'farmerb@example.com',
        password: 'FarmerBPassword2026!',
        privacyConsent: true,
      });
    await farmerBAgent
      .post('/api/auth/login')
      .set('X-SoilSync-Request', '1')
      .send({ email: 'farmerb@example.com', password: 'FarmerBPassword2026!' });

    const stolenGet = await farmerBAgent.get(`/api/reports/${reportId}`);
    expect(stolenGet.status).toBe(404);
  });

  it('supports password reset, profile updates, Google Sign-In via verified identity, and account deletion', async () => {
    const agent = request.agent(app);

    // Google Sign-In creates verified Google user without password
    const googleRes = await loginFarmerWithGoogle({
      idToken: 'mock-id-token',
      customVerifier: async () => ({
        googleSubject: 'google-sub-123456',
        email: 'google.farmer@example.com',
        emailVerified: true,
        displayName: 'Google Farmer',
      }),
    });
    expect(googleRes.user.googleLinked).toBe(true);
    expect(googleRes.user.hasPassword).toBe(false);

    // Register password user & test password reset + profile + deletion
    await agent
      .post('/api/auth/register')
      .set('X-SoilSync-Request', '1')
      .send({
        displayName: 'Reset User',
        email: 'reset@example.com',
        password: 'InitialPassword2026!',
        privacyConsent: true,
      });
    clearCapturedTestEmails();
    const fpRes = await agent
      .post('/api/auth/forgot-password')
      .set('X-SoilSync-Request', '1')
      .send({ email: 'reset@example.com' });
    expect(fpRes.status).toBe(200);

    const resetTok = extractTokenFromEmail(getCapturedTestEmails()[0]);
    const rpRes = await agent
      .post('/api/auth/reset-password')
      .set('X-SoilSync-Request', '1')
      .send({ token: resetTok, newPassword: 'UpdatedPassword2026!' });
    expect(rpRes.status).toBe(200);

    const loginNew = await agent
      .post('/api/auth/login')
      .set('X-SoilSync-Request', '1')
      .send({ email: 'reset@example.com', password: 'UpdatedPassword2026!' });
    expect(loginNew.status).toBe(200);

    // Profile update
    const profRes = await agent
      .patch('/api/users/me')
      .set('X-SoilSync-Request', '1')
      .send({ state: 'Maharashtra', district: 'Nashik', preferredAreaUnit: 'hectare' });
    expect(profRes.status).toBe(200);
    expect(profRes.body.data.user.preferredAreaUnit).toBe('hectare');

    // Account deletion
    const delRes = await agent
      .delete('/api/users/me')
      .set('X-SoilSync-Request', '1')
      .send({ password: 'UpdatedPassword2026!', confirmationText: 'DELETE' });
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);
  });
});
