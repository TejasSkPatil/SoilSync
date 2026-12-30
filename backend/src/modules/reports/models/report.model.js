import mongoose from 'mongoose';
import { REPORT_SCHEMA_VERSION, REPORT_STATUSES } from '../report.constants.js';

const locationSchema = new mongoose.Schema(
  {
    state: { type: String, maxlength: 100, default: null },
    district: { type: String, maxlength: 100, default: null },
    village: { type: String, maxlength: 120, default: null },
  },
  { _id: false }
);

const areaSchema = new mongoose.Schema(
  {
    value: { type: Number, min: 0, default: null },
    unit: { type: String, maxlength: 30, default: null },
    hectares: { type: Number, min: 0, default: null },
    acres: { type: Number, min: 0, default: null },
  },
  { _id: false }
);

const farmSummarySchema = new mongoose.Schema(
  {
    crop: { type: String, maxlength: 80, default: null },
    cropStage: { type: String, maxlength: 80, default: null },
    area: { type: areaSchema, default: undefined },
    location: { type: locationSchema, default: undefined },
    season: { type: String, maxlength: 60, default: null },
    irrigationMethod: { type: String, maxlength: 80, default: null },
    selectedSampleIndex: { type: Number, min: 1, max: 100, default: 1 },
  },
  { _id: false }
);

const warningSchema = new mongoose.Schema(
  {
    code: { type: String, maxlength: 80, required: true },
    message: { type: String, maxlength: 500, required: true },
    severity: { type: String, maxlength: 30, default: 'warning' },
  },
  { _id: false }
);

const reportSnapshotSchema = new mongoose.Schema(
  {
    status: { type: String, enum: REPORT_STATUSES, required: true },
    actionable: { type: Boolean, required: true },
    farmSummary: { type: farmSummarySchema, required: true },
    soilAnalysis: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    machineLearning: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    agronomy: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    explanation: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    quality: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    provenance: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    warnings: { type: [warningSchema], default: [] },
    requiredActions: { type: [String], default: [] },
    references: { type: [mongoose.Schema.Types.Mixed], default: [] },
    calculationTrace: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { _id: false }
);

const versionsSchema = new mongoose.Schema(
  {
    calculationEngine: { type: String, maxlength: 40, default: null },
    agriculturalGuideline: { type: String, maxlength: 80, default: null },
    fertilizerCatalog: { type: String, maxlength: 40, default: null },
    mlModel: { type: String, maxlength: 60, default: null },
    geminiPrompt: { type: String, maxlength: 40, default: null },
    documentTemplate: { type: String, maxlength: 40, default: null },
  },
  { _id: false }
);

const reportSchema = new mongoose.Schema(
  {
    reportId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      maxlength: 32,
    },
    ownerId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    ownerType: {
      type: String,
      enum: ['anonymous', 'user'],
      default: 'anonymous',
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    favorite: {
      type: Boolean,
      default: false,
    },
    reportType: {
      type: String,
      enum: ['soil_analysis'],
      default: 'soil_analysis',
      required: true,
    },
    recommendationStatus: {
      type: String,
      enum: REPORT_STATUSES,
      required: true,
    },
    schemaVersion: {
      type: String,
      default: REPORT_SCHEMA_VERSION,
      required: true,
    },
    idempotencyKey: {
      type: String,
      trim: true,
      maxlength: 120,
      default: undefined,
    },
    snapshot: {
      type: reportSnapshotSchema,
      required: true,
      immutable: true,
    },
    versions: {
      type: versionsSchema,
      default: () => ({}),
      immutable: true,
    },
    analyzedAt: {
      type: Date,
      required: true,
      immutable: true,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
  },
  {
    collection: 'reports',
    timestamps: true,
  }
);

// Owner-scoped and operational indexes
reportSchema.index({ ownerId: 1, createdAt: -1, _id: -1 });
reportSchema.index({ ownerId: 1, favorite: 1, createdAt: -1 });
reportSchema.index({ ownerId: 1, 'snapshot.farmSummary.crop': 1, createdAt: -1 });
reportSchema.index({ ownerId: 1, recommendationStatus: 1, createdAt: -1 });
reportSchema.index(
  { ownerId: 1, idempotencyKey: 1 },
  { unique: true, partialFilterExpression: { idempotencyKey: { $type: 'string' } } }
);
reportSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export const ReportModel =
  mongoose.models.Report || mongoose.model('Report', reportSchema);
