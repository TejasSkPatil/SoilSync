import { envConfig } from '../../config/index.js';

export const GEMINI_CONFIG = {
  get model() {
    return envConfig.geminiModel;
  },
  get timeoutMs() {
    return envConfig.geminiTimeoutMs;
  },
  get maxRetries() {
    return envConfig.geminiMaxRetries;
  },
  temperature: 0.1,
};
