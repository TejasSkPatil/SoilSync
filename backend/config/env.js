import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load root .env if present, without overwriting existing cloud environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  MONGODB_URI: z.string().optional().default(''),
  GEMINI_API_KEY: z.string().optional().default(''),
  Gemini_APi_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-2.5-flash'),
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
  // Prefer standard GEMINI_API_KEY, fall back to Gemini_APi_KEY
  const resolvedGeminiKey = data.GEMINI_API_KEY || data.Gemini_APi_KEY || '';

  return {
    port: data.PORT,
    nodeEnv: data.NODE_ENV,
    mongodbUri: data.MONGODB_URI,
    geminiApiKey: resolvedGeminiKey,
    geminiModel: data.GEMINI_MODEL,
    mlServiceUrl: data.ML_SERVICE_URL.replace(/\/+$/, ''),
    clientUrl: data.CLIENT_URL.replace(/\/+$/, ''),
    hasMongoUri: Boolean(data.MONGODB_URI),
    hasGeminiKey: Boolean(resolvedGeminiKey),
  };
}

export const envConfig = loadEnvConfig();
