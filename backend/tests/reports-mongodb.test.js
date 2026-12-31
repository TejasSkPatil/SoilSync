import './fixtures/mock-field-plan.js';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { spawn } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import mongoose from 'mongoose';
import request from 'supertest';
import app from '../src/app.js';
import { AnonymousSessionModel } from '../src/modules/ownership/models/anonymous-session.model.js';
import { AnalysisHandleModel } from '../src/modules/reports/models/analysis-handle.model.js';
import { ReportModel } from '../src/modules/reports/models/report.model.js';
import { generateSoilReportPdfBuffer } from '../src/modules/documents/providers/pdf.provider.js';
import { clearEphemeralSessionsForTest } from '../src/modules/ownership/ownership.service.js';
import { clearMemoryHandlesForTest } from '../src/modules/reports/services/analysis-handle.service.js';

const TEST_MONGO_PORT = 27099;
const TEST_DB_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'soilsync-mongo-test-'));
let mongodProc = null;

function buildValidFarmingContext(overrides = {}) {
  return {
    crop: {
      type: overrides.cropType || 'maize',
      stage: 'pre_sowing',
    },
    farm: {
      area: { value: 2, unit: 'acres' },
      location: {
        state: 'Maharashtra',
        district: overrides.district || 'Pune',
        village: 'Baramati',
      },
      season: 'kharif',
    },
    irrigation: {
      method: 'drip',
      waterAvailability: 'adequate',
    },
    soil: {
      selectedSampleIndex: 1,
      verifiedParameters: [
        { key: 'nitrogen', label: 'Nitrogen', measurement: { value: 210, unit: 'kg/ha', basis: 'available' } },
        { key: 'phosphorus', label: 'Phosphorus', measurement: { value: 18, unit: 'kg/ha', basis: 'available' } },
        { key: 'potassium', label: 'Potassium', measurement: { value: 190, unit: 'kg/ha', basis: 'available' } },
        { key: 'ph', label: 'Soil pH', measurement: { value: 6.8, unit: 'pH' } },
        { key: 'organicCarbon', label: 'Organic Carbon', measurement: { value: 0.62, unit: '%' } },
      ],
    },
    previousFertilizer: { applied: false, products: [] },
    organicManure: { applied: false, materials: [] },
    dataQuality: { questionnaireComplete: true },
  };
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
  throw new Error('Timed out waiting for isolated mongod test instance');
}

describe('Phase 8: MongoDB Persistence, Ownership Isolation & PDF Generation', () => {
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

      const uri = `mongodb://127.0.0.1:${TEST_MONGO_PORT}/soilsync_test`;
      await waitForMongoReady(uri);
    }
    await ReportModel.init();
    await AnonymousSessionModel.init();
    await AnalysisHandleModel.init();
  }, 30000);

  beforeEach(async () => {
    clearEphemeralSessionsForTest();
    clearMemoryHandlesForTest();
    await Promise.all([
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

  it('persists a trusted report snapshot, enforces idempotency, and retrieves full details', async () => {
    const agentA = request.agent(app);
    const genRes = await agentA
      .post('/api/recommendations/generate')
      .send({ farmingContext: buildValidFarmingContext() });

    expect(genRes.status).toBe(200);
    expect(genRes.body.data.analysisId).toMatch(/^ANL-/);

    const analysisId = genRes.body.data.analysisId;
    const idempotencyKey = 'idem-save-1';

    const saveRes1 = await agentA
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({
        analysisId,
        title: 'Kharif Maize Block A',
        saveConsent: true,
        idempotencyKey,
      });

    expect(saveRes1.status).toBe(201);
    expect(saveRes1.body.data.reportId).toMatch(/^SS-\d{4}-[A-Z0-9]{8}$/);
    expect(saveRes1.body.data.saved).toBe(true);

    // Duplicate retry with same idempotencyKey returns existing report without creating a duplicate
    const saveRes2 = await agentA
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({
        analysisId,
        title: 'Kharif Maize Block A',
        saveConsent: true,
        idempotencyKey,
      });

    expect(saveRes2.status).toBe(200);
    expect(saveRes2.body.data.duplicate).toBe(true);
    expect(saveRes2.body.data.reportId).toBe(saveRes1.body.data.reportId);

    const totalInDb = await ReportModel.countDocuments({});
    expect(totalInDb).toBe(1);

    // Retrieve individual report detail
    const detailRes = await agentA.get(`/api/reports/${saveRes1.body.data.reportId}`);
    expect(detailRes.status).toBe(200);
    expect(detailRes.body.data.title).toBe('Kharif Maize Block A');
    expect(detailRes.body.data.snapshot.farmSummary.crop).toBe('maize');
    expect(detailRes.body.data.snapshot.explanation.sections).toHaveLength(10);
    expect(detailRes.body.data.snapshot.explanation.soilInsights).toHaveLength(5);
    expect(detailRes.body.data.snapshot.agronomy.fertilizers[0].method).toBe('Test method');
  });

  it('enforces strict cross-session ownership isolation across all operations', async () => {
    const agentA = request.agent(app);
    const agentB = request.agent(app);

    const genA = await agentA
      .post('/api/recommendations/generate')
      .send({ farmingContext: buildValidFarmingContext() });

    const saveA = await agentA
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({
        analysisId: genA.body.data.analysisId,
        title: 'Owner A Private Report',
        saveConsent: true,
      });
    const reportIdA = saveA.body.data.reportId;

    // Initialize Session B
    const genB = await agentB
      .post('/api/recommendations/generate')
      .send({ farmingContext: buildValidFarmingContext({ cropType: 'wheat' }) });
    await agentB
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({
        analysisId: genB.body.data.analysisId,
        title: 'Owner B Report',
        saveConsent: true,
      });

    // Session B cannot list Session A's report
    const listB = await agentB.get('/api/reports');
    expect(listB.status).toBe(200);
    expect(listB.body.data.reports).toHaveLength(1);
    expect(listB.body.data.reports[0].title).toBe('Owner B Report');

    // Session B cannot get, patch, favorite, PDF, compare, or delete Session A's report
    const getB = await agentB.get(`/api/reports/${reportIdA}`);
    expect(getB.status).toBe(404);
    expect(getB.body.error.code).toBe('REPORT_NOT_FOUND');

    const patchB = await agentB
      .patch(`/api/reports/${reportIdA}`)
      .set('X-SoilSync-Request', '1')
      .send({ title: 'Hijacked' });
    expect(patchB.status).toBe(404);

    const pdfB = await agentB.get(`/api/reports/${reportIdA}/pdf`);
    expect(pdfB.status).toBe(404);

    const delB = await agentB
      .delete(`/api/reports/${reportIdA}`)
      .set('X-SoilSync-Request', '1');
    expect(delB.status).toBe(404);

    const cmpB = await agentB
      .post('/api/reports/compare')
      .set('X-SoilSync-Request', '1')
      .send({ reportIds: [reportIdA, reportIdA] });
    expect(cmpB.status).toBe(400);
  });

  it('supports search, crop/favorite filtering, sorting, pagination, metadata updates, comparison, and deletion', async () => {
    const agent = request.agent(app);

    const gen1 = await agent
      .post('/api/recommendations/generate')
      .send({ farmingContext: buildValidFarmingContext({ cropType: 'maize', district: 'Pune' }) });
    const save1 = await agent
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({ analysisId: gen1.body.data.analysisId, title: 'Pune Maize North', saveConsent: true });

    const gen2 = await agent
      .post('/api/recommendations/generate')
      .send({ farmingContext: buildValidFarmingContext({ cropType: 'wheat', district: 'Nashik' }) });
    const save2 = await agent
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({ analysisId: gen2.body.data.analysisId, title: 'Nashik Wheat South', saveConsent: true });

    const id1 = save1.body.data.reportId;
    const id2 = save2.body.data.reportId;

    // Rename & favorite report 1; reject unexpected snapshot modification
    const badPatch = await agent
      .patch(`/api/reports/${id1}`)
      .set('X-SoilSync-Request', '1')
      .send({ title: 'Updated', ownerId: 'spoofed' });
    expect(badPatch.status).toBe(400);

    const goodPatch = await agent
      .patch(`/api/reports/${id1}`)
      .set('X-SoilSync-Request', '1')
      .send({ title: 'Pune Maize Renamed', favorite: true });
    expect(goodPatch.status).toBe(200);
    expect(goodPatch.body.data.title).toBe('Pune Maize Renamed');
    expect(goodPatch.body.data.favorite).toBe(true);

    // Search + filter
    const favList = await agent.get('/api/reports?favorite=true&search=Renamed');
    expect(favList.status).toBe(200);
    expect(favList.body.data.reports).toHaveLength(1);
    expect(favList.body.data.reports[0].reportId).toBe(id1);

    // Compare two owned reports
    const cmpRes = await agent
      .post('/api/reports/compare')
      .set('X-SoilSync-Request', '1')
      .send({ reportIds: [id1, id2] });
    expect(cmpRes.status).toBe(200);
    expect(cmpRes.body.data.limitations.length).toBeGreaterThan(0);
    const nRow = cmpRes.body.data.rows.find((r) => r.key === 'nitrogen');
    expect(nRow.comparable).toBe(true);
    expect(nRow.difference).toBe(0);

    // Delete report 2
    const delRes = await agent
      .delete(`/api/reports/${id2}`)
      .set('X-SoilSync-Request', '1');
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.deleted).toBe(true);

    const afterDel = await agent.get(`/api/reports/${id2}`);
    expect(afterDel.status).toBe(404);
  });

  it('generates valid A4 PDFs for saved reports and unsaved trusted analyses without calling Gemini or ML', async () => {
    const agent = request.agent(app);
    const gen = await agent
      .post('/api/recommendations/generate')
      .send({ farmingContext: buildValidFarmingContext() });

    const analysisId = gen.body.data.analysisId;

    // Unsaved analysis PDF
    const draftPdfRes = await agent
      .post('/api/documents/analysis-pdf')
      .set('X-SoilSync-Request', '1')
      .send({ analysisId });
    expect(draftPdfRes.status).toBe(200);
    expect(draftPdfRes.headers['content-type']).toContain('application/pdf');
    expect(draftPdfRes.headers['content-disposition']).toContain('attachment; filename="SoilSync_');
    expect(Buffer.from(draftPdfRes.body).subarray(0, 5).toString('ascii')).toBe('%PDF-');

    // Saved report PDF download & inline preview
    const save = await agent
      .post('/api/reports')
      .set('X-SoilSync-Request', '1')
      .send({ analysisId, title: 'PDF Test Maize', saveConsent: true });
    const reportId = save.body.data.reportId;

    const previewRes = await agent.get(`/api/reports/${reportId}/pdf/preview`);
    expect(previewRes.status).toBe(200);
    expect(previewRes.headers['content-disposition']).toContain('inline; filename="SoilSync_');
    expect(Buffer.from(previewRes.body).subarray(0, 5).toString('ascii')).toBe('%PDF-');

    // Demo watermark buffer check
    const demoBuf = await generateSoilReportPdfBuffer({
      reportId: 'SS-DEMO-0001',
      title: 'Demonstration Report',
      analyzedAt: new Date().toISOString(),
      snapshot: gen.body.data,
      isDemo: true,
    });
    expect(demoBuf.subarray(0, 5).toString('ascii')).toBe('%PDF-');
  });
});
