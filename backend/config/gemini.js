import { GoogleGenAI } from '@google/genai';
import { envConfig } from './env.js';

let geminiClient = null;

export function getGeminiClient() {
  if (!envConfig.hasGeminiKey) {
    return null;
  }

  if (!geminiClient) {
    geminiClient = new GoogleGenAI({ apiKey: envConfig.geminiApiKey });
  }

  return geminiClient;
}

export function getGeminiModelName() {
  return envConfig.geminiModel;
}
