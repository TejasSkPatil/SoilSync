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
  MONGODB_URI: z
    .string()
    .optional()
    .default('')
    .refine(
      (val) => !val || (!val.includes('MONGODB_URI=') && (val.startsWith('mongodb://') || val.startsWith('mongodb+srv://'))),
      'MONGODB_URI must start with mongodb:// or mongodb+srv:// without duplicate prefix',
    ),
  MONGODB_DB_NAME: z.string().trim().optional().default(''),
  MONGODB_MAX_POOL_SIZE: z.coerce.number().int().min(1).max(50).default(10),
  MONGODB_MIN_POOL_SIZE: z.coerce.number().int().min(0).max(10).default(0),
  MONGODB_SERVER_SELECTION_TIMEOUT_MS: z.coerce.number().int().min(1000).max(30000).default(10000),
  GEMINI_API_KEY: z.string().optional().default(''),
  Gemini_APi_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().trim().min(1).default('gemini-2.5-flash'),
  GEMINI_TIMEOUT_MS: z.coerce.number().int().positive().default(45000),
  GEMINI_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  NVIDIA_API_KEY: z.string().optional().default(''),
  NVIDIA_BASE_URL: z
    .string()
    .url()
    .refine((val) => val.startsWith('https://'), 'NVIDIA_BASE_URL must use HTTPS')
    .default('https://integrate.api.nvidia.com/v1'),
  NVIDIA_MODEL: z.string().trim().min(1).default('nvidia/nemotron-3-ultra-550b-a55b'),
  NVIDIA_TIMEOUT_MS: z.coerce.number().int().positive().max(300000).default(60000),
  NVIDIA_MAX_RETRIES: z.coerce.number().int().min(0).max(5).default(2),
  NVIDIA_MAX_OUTPUT_TOKENS: z.coerce.number().int().min(256).max(16384).default(4096),
  SOIL_EXTRACTION_PROVIDER: z.enum(['gemini', 'nvidia']).default('gemini'),
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().max(50).default(10),
  MAX_PDF_PAGES: z.coerce.number().int().positive().max(50).default(10),
  ML_SERVICE_URL: z.string().url().default('http://localhost:8000'),
  ML_REQUEST_TIMEOUT_MS: z.coerce.number().int().positive().default(10000),
  CLIENT_URL: z
    .string()
    .default('http://localhost:4200')
    .refine(
      (val) => val.split(',').every((item) => {
        try {
          return Boolean(new URL(item.trim()));
        } catch {
          return false;
        }
      }),
      'CLIENT_URL must contain valid URL(s)',
    ),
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
  GOOGLE_CLIENT_ID: z.string().optional().default(''),
  APP_PUBLIC_URL: z.string().url().default('http://localhost:4200'),
  AUTH_COOKIE_NAME: z.string().trim().min(1).default('soilsync_auth'),
  SESSION_TTL_SECONDS: z.coerce.number().int().positive().default(86400),
  REMEMBER_ME_TTL_SECONDS: z.coerce.number().int().positive().default(2592000),
  EMAIL_VERIFICATION_TTL_SECONDS: z.coerce.number().int().positive().default(86400),
  PASSWORD_RESET_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
  SMTP_HOST: z.string().optional().default(''),
  SMTP_PORT: z.coerce.number().int().positive().default(587),
  SMTP_USER: z.string().optional().default(''),
  SMTP_PASSWORD: z.string().optional().default(''),
  EMAIL_FROM: z.string().optional().default('noreply@soilsync.local'),
  OCR_ENABLED: z.string().optional().default('false'),
  OCR_SERVICE_URL: z.string().url().default('http://localhost:8001'),
  OCR_TIMEOUT_MS: z.coerce.number().int().positive().default(60000),
});

export function loadEnvConfig(rawEnv = process.env) {
  const parsed = envSchema.safeParse({
    PORT: rawEnv.PORT || undefined,
    NODE_ENV: rawEnv.NODE_ENV || undefined,
    MONGODB_URI: rawEnv.MONGODB_URI || '',
    MONGODB_DB_NAME: rawEnv.MONGODB_DB_NAME || '',
    MONGODB_MAX_POOL_SIZE: rawEnv.MONGODB_MAX_POOL_SIZE || undefined,
    MONGODB_MIN_POOL_SIZE: rawEnv.MONGODB_MIN_POOL_SIZE ?? undefined,
    MONGODB_SERVER_SELECTION_TIMEOUT_MS: rawEnv.MONGODB_SERVER_SELECTION_TIMEOUT_MS || undefined,
    GEMINI_API_KEY: rawEnv.GEMINI_API_KEY || '',
    Gemini_APi_KEY: rawEnv.Gemini_APi_KEY || '',
    SOIL_EXTRACTION_PROVIDER: rawEnv.SOIL_EXTRACTION_PROVIDER,
    GEMINI_MODEL: rawEnv.GEMINI_MODEL || undefined,
    GEMINI_TIMEOUT_MS: rawEnv.GEMINI_TIMEOUT_MS || undefined,
    GEMINI_MAX_RETRIES: rawEnv.GEMINI_MAX_RETRIES ?? undefined,
    NVIDIA_API_KEY: rawEnv.NVIDIA_API_KEY || '',
    NVIDIA_BASE_URL: rawEnv.NVIDIA_BASE_URL || undefined,
    NVIDIA_MODEL: rawEnv.NVIDIA_MODEL || undefined,
    NVIDIA_TIMEOUT_MS: rawEnv.NVIDIA_TIMEOUT_MS || undefined,
    NVIDIA_MAX_RETRIES: rawEnv.NVIDIA_MAX_RETRIES ?? undefined,
    NVIDIA_MAX_OUTPUT_TOKENS: rawEnv.NVIDIA_MAX_OUTPUT_TOKENS || undefined,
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
    GOOGLE_CLIENT_ID: rawEnv.GOOGLE_CLIENT_ID || '',
    APP_PUBLIC_URL: rawEnv.APP_PUBLIC_URL || undefined,
    AUTH_COOKIE_NAME: rawEnv.AUTH_COOKIE_NAME || undefined,
    SESSION_TTL_SECONDS: rawEnv.SESSION_TTL_SECONDS || undefined,
    REMEMBER_ME_TTL_SECONDS: rawEnv.REMEMBER_ME_TTL_SECONDS || undefined,
    EMAIL_VERIFICATION_TTL_SECONDS: rawEnv.EMAIL_VERIFICATION_TTL_SECONDS || undefined,
    PASSWORD_RESET_TTL_SECONDS: rawEnv.PASSWORD_RESET_TTL_SECONDS || undefined,
    SMTP_HOST: rawEnv.SMTP_HOST || '',
    SMTP_PORT: rawEnv.SMTP_PORT || undefined,
    SMTP_USER: rawEnv.SMTP_USER || '',
    SMTP_PASSWORD: rawEnv.SMTP_PASSWORD || '',
    EMAIL_FROM: rawEnv.EMAIL_FROM || undefined,
    OCR_ENABLED: rawEnv.OCR_ENABLED ?? undefined,
    OCR_SERVICE_URL: rawEnv.OCR_SERVICE_URL || undefined,
    OCR_TIMEOUT_MS: rawEnv.OCR_TIMEOUT_MS || undefined,
  });

  if (!parsed.success) {
    if (parsed.error.issues.some(issue => issue.path[0] === 'SOIL_EXTRACTION_PROVIDER')) {
      throw new Error('Unsupported SOIL_EXTRACTION_PROVIDER. Expected gemini or nvidia.');
    }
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
    mongodbDbName: data.MONGODB_DB_NAME,
    mongodbMaxPoolSize: data.MONGODB_MAX_POOL_SIZE,
    mongodbMinPoolSize: Math.min(data.MONGODB_MIN_POOL_SIZE, data.MONGODB_MAX_POOL_SIZE),
    mongodbServerSelectionTimeoutMs: data.MONGODB_SERVER_SELECTION_TIMEOUT_MS,
    geminiApiKey: resolvedGeminiKey,
    soilExtractionProvider: data.SOIL_EXTRACTION_PROVIDER,
    geminiModel: data.GEMINI_MODEL,
    geminiTimeoutMs: data.GEMINI_TIMEOUT_MS,
    geminiMaxRetries: data.GEMINI_MAX_RETRIES,
    nvidiaApiKey: data.NVIDIA_API_KEY,
    nvidiaBaseUrl: data.NVIDIA_BASE_URL.replace(/\/+$/, ''),
    nvidiaModel: data.NVIDIA_MODEL,
    nvidiaTimeoutMs: data.NVIDIA_TIMEOUT_MS,
    nvidiaMaxRetries: data.NVIDIA_MAX_RETRIES,
    nvidiaMaxOutputTokens: data.NVIDIA_MAX_OUTPUT_TOKENS,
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
    googleClientId: data.GOOGLE_CLIENT_ID,
    hasGoogleAuth: Boolean(data.GOOGLE_CLIENT_ID),
    appPublicUrl: data.APP_PUBLIC_URL.replace(/\/+$/, ''),
    authCookieName: data.AUTH_COOKIE_NAME,
    sessionTtlSeconds: data.SESSION_TTL_SECONDS,
    rememberMeTtlSeconds: data.REMEMBER_ME_TTL_SECONDS,
    emailVerificationTtlSeconds: data.EMAIL_VERIFICATION_TTL_SECONDS,
    passwordResetTtlSeconds: data.PASSWORD_RESET_TTL_SECONDS,
    smtpHost: data.SMTP_HOST,
    smtpPort: data.SMTP_PORT,
    smtpUser: data.SMTP_USER,
    smtpPassword: data.SMTP_PASSWORD,
    emailFrom: data.EMAIL_FROM,
    hasSmtpConfig: Boolean(data.SMTP_HOST && data.SMTP_USER && data.SMTP_PASSWORD),
    ocrEnabled: data.OCR_ENABLED === 'true',
    ocrServiceUrl: data.OCR_SERVICE_URL.replace(/\/+$/, ''),
    ocrTimeoutMs: data.OCR_TIMEOUT_MS,
    hasMongoUri: Boolean(data.MONGODB_URI),
    hasGeminiKey: Boolean(resolvedGeminiKey),
  };
}

export const envConfig = loadEnvConfig();
