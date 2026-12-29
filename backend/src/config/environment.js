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
  CLIENT_URL: z.string().url().default('http://localhost:4200'),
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
    CLIENT_URL: rawEnv.CLIENT_URL || undefined,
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
    clientUrl: data.CLIENT_URL.replace(/\/+$/, ''),
    hasMongoUri: Boolean(data.MONGODB_URI),
    hasGeminiKey: Boolean(resolvedGeminiKey),
  };
}

export const envConfig = loadEnvConfig();
