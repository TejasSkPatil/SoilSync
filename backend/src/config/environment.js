import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { logger } from './logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env if present, without overwriting existing cloud environment variables
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGODB_URI: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  Gemini_APi_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-2.5-flash'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(45000),
  GEMINI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().max(50).default(10),
  MAX_PDF_PAGES: z.coerce.number().int().positive().max(50).default(10),
  ML_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  ML_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  CLIENT_URL: z.string().url().default('http://localhost:4200'),
  ENABLE_ML_ASSISTANCE: z.string().optional().default('true'),
  ENABLE_AI_EXPLANATIONS: z.string().optional().default('true'),
  ENABLE_WEATHER_ASSISTANCE: z.string().optional().default('false'),
  REPORT_PAGE_SIZE: z.coerce.number().int().positive().max(100).default(10),
  REPORT_MAX_PAGE_SIZE: z.coerce.number().int().positive().max(100).default(50),
  PDF_GENERATION_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
  PDF_MAX_CONCURRENT_JOBS: z.coerce.number().int().positive().max(10).default(2),
  SESSION_COOKIE_NAME: z.string().trim().min(1).default('soilsync_sid'),
  ANONYMOUS_SESSION_TTL_DAYS: z.coerce.number().int().positive().max(365).default(90),
  REPORT_RETENTION_DAYS: z.coerce.number().int().positive().max(3650).default(365),
  ANALYSIS_HANDLE_TTL_HOURS: z.coerce.number().int().positive().max(168).default(24),
});

export function loadEnvConfig(rawEnv = process.env) {
  const parsed = envSchema.safeParse({
    PORT: rawEnv.PORT || undefined,
    NODE_ENV: rawEnv.NODE_ENV || undefined,
    MONGODB_URI: rawEnv.MONGODB_URI || '',
    GEMINI_API_KEY: rawEnv.GEMINI_API_KEY || '',
    Gemini_APi_KEY: rawEnv.Gemini_APi_KEY || '',
    GEMINI_MODEL: rawEnv.GEMINI_MODEL || undefined,
    GEMINI_TIMEOUT_MS: rawEnv.GEMINI_TIMEOUT_MS || undefined,
    GEMINI_MAX_RETRIES: rawEnv.GEMINI_MAX_RETRIES ?? undefined,
    MAX_UPLOAD_SIZE_MB: rawEnv.MAX_UPLOAD_SIZE_MB || undefined,
    MAX_PDF_PAGES: rawEnv.MAX_PDF_PAGES || undefined,
    ML_SERVICE_URL: rawEnv.ML_SERVICE_URL || undefined,
    ML_REQUEST_TIMEOUT_MS: rawEnv.ML_REQUEST_TIMEOUT_MS || undefined,
    CLIENT_URL: rawEnv.CLIENT_URL || undefined,
    ENABLE_ML_ASSISTANCE: rawEnv.ENABLE_ML_ASSISTANCE ?? undefined,
    ENABLE_AI_EXPLANATIONS: rawEnv.ENABLE_AI_EXPLANATIONS ?? undefined,
    ENABLE_WEATHER_ASSISTANCE: rawEnv.ENABLE_WEATHER_ASSISTANCE ?? undefined,
    REPORT_PAGE_SIZE: rawEnv.REPORT_PAGE_SIZE || undefined,
    REPORT_MAX_PAGE_SIZE: rawEnv.REPORT_MAX_PAGE_SIZE || undefined,
    PDF_GENERATION_TIMEOUT_MS: rawEnv.PDF_GENERATION_TIMEOUT_MS || undefined,
    PDF_MAX_CONCURRENT_JOBS: rawEnv.PDF_MAX_CONCURRENT_JOBS || undefined,
    SESSION_COOKIE_NAME: rawEnv.SESSION_COOKIE_NAME || undefined,
    ANONYMOUS_SESSION_TTL_DAYS: rawEnv.ANONYMOUS_SESSION_TTL_DAYS || undefined,
    REPORT_RETENTION_DAYS: rawEnv.REPORT_RETENTION_DAYS || undefined,
    ANALYSIS_HANDLE_TTL_HOURS: rawEnv.ANALYSIS_HANDLE_TTL_HOURS || undefined,
  });

  if (!parsed.success) {
    logger.error('Invalid environment configuration', {
      issues: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    });
    throw new Error('Environment validation failed');
  }

  const data = parsed.data;
  const resolvedGeminiKey = data.GEMINI_API_KEY || data.Gemini_APi_KEY || '';

  return {
    port: data.PORT,
    nodeEnv: data.NODE_ENV,
    mongodbUri: data.MONGODB_URI,
    geminiApiKey: resolvedGeminiKey,
    geminiModel: data.GEMINI_MODEL,
    geminiTimeoutMs: data.GEMINI_TIMEOUT_MS,
    geminiMaxRetries: data.GEMINI_MAX_RETRIES,
    maxUploadSizeMb: data.MAX_UPLOAD_SIZE_MB,
    maxUploadSizeBytes: Math.round(data.MAX_UPLOAD_SIZE_MB * 1024 * 1024),
    maxPdfPages: data.MAX_PDF_PAGES,
    mlServiceUrl: data.ML_SERVICE_URL.replace(/\/+$/, ''),
    mlRequestTimeoutMs: data.ML_REQUEST_TIMEOUT_MS,
    clientUrl: data.CLIENT_URL.replace(/\/+$/, ''),
    enableMlAssistance: data.ENABLE_ML_ASSISTANCE !== 'false',
    enableAiExplanations: data.ENABLE_AI_EXPLANATIONS !== 'false',
    enableWeatherAssistance: data.ENABLE_WEATHER_ASSISTANCE === 'true',
    reportPageSize: data.REPORT_PAGE_SIZE,
    reportMaxPageSize: data.REPORT_MAX_PAGE_SIZE,
    pdfGenerationTimeoutMs: data.PDF_GENERATION_TIMEOUT_MS,
    pdfMaxConcurrentJobs: data.PDF_MAX_CONCURRENT_JOBS,
    sessionCookieName: data.SESSION_COOKIE_NAME,
    anonymousSessionTtlDays: data.ANONYMOUS_SESSION_TTL_DAYS,
    reportRetentionDays: data.REPORT_RETENTION_DAYS,
    analysisHandleTtlHours: data.ANALYSIS_HANDLE_TTL_HOURS,
    hasMongoUri: Boolean(data.MONGODB_URI),
    hasGeminiKey: Boolean(resolvedGeminiKey),
  };
}

export const envConfig = loadEnvConfig();
