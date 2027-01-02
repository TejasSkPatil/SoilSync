import { QUESTION_BANK } from '../backend/src/modules/questionnaire/question-bank/index.js';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const i18nDir = path.resolve(__dirname, '../frontend/public/i18n');
const languages = ['en', 'hi', 'mr'];

function flattenKeys(obj, prefix = '', out = new Map()) {
  for (const [key, val] of Object.entries(obj)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      flattenKeys(val, fullKey, out);
    } else {
      out.set(fullKey, val);
    }
  }
  return out;
}

function extractPlaceholders(str) {
  if (typeof str !== 'string') return [];
  return Array.from(str.matchAll(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g), (m) => m[1]).sort();
}

const dicts = new Map();
let hasError = false;

for (const lang of languages) {
  const filePath = path.join(i18nDir, `${lang}.json`);
  if (!fs.existsSync(filePath)) {
    console.error(`Missing translation file: ${filePath}`);
    hasError = true;
    continue;
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    dicts.set(lang, flattenKeys(parsed));
  } catch (err) {
    console.error(`Invalid JSON in ${filePath}: ${err.message}`);
    hasError = true;
  }
}

const enMap = dicts.get('en');
if (!enMap) {
  process.exit(1);
}

for (const [lang, map] of dicts.entries()) {
  for (const [key, enVal] of enMap.entries()) {
    if (!map.has(key)) {
      console.error(`[${lang}] Missing key: ${key}`);
      hasError = true;
      continue;
    }
    const val = map.get(key);
    if (typeof val !== 'string' || val.trim().length === 0) {
      console.error(`[${lang}] Empty translation for key: ${key}`);
      hasError = true;
      continue;
    }
    const enPlaceholders = extractPlaceholders(enVal).join(',');
    const langPlaceholders = extractPlaceholders(val).join(',');
    if (enPlaceholders !== langPlaceholders) {
      console.error(
        `[${lang}] Placeholder mismatch for "${key}": expected [${enPlaceholders}], found [${langPlaceholders}]`,
      );
      hasError = true;
    }
  }

  for (const extraKey of map.keys()) {
    if (!enMap.has(extraKey)) {
      console.error(`[${lang}] Extra key not in en.json: ${extraKey}`);
      hasError = true;
    }
  }
}

// Data-driven labels can be missing in every dictionary and still pass key parity.
const labels = new Set([...enMap.values()].map(value => String(value).toLowerCase()));
for (const question of QUESTION_BANK) {
  const options = (question.options ?? []).map(option => option.label);
  for (const label of [question.title, question.description, question.whyAsking, ...options]) {
    if (!label || /^NPK \d+:\d+:\d+$/.test(label)) continue;
    if (!labels.has(label.toLowerCase())) {
      console.error(`[en] Missing question label for ${question.id}: ${label}`);
      hasError = true;
    }
  }
}

if (hasError) {
  process.exit(1);
}

console.log(`i18n check passed: ${enMap.size} keys verified across [${languages.join(', ')}]`);
