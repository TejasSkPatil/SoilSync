export const SUPPORTED_LANGUAGE_CODES = ['en', 'hi', 'mr'];

export const SUPPORTED_LANGUAGES = Object.freeze([
  {
    code: 'en',
    label: 'English',
    nativeName: 'English',
    locale: 'en-IN',
    direction: 'ltr',
    geminiInstruction: 'English',
  },
  {
    code: 'hi',
    label: 'Hindi',
    nativeName: 'हिन्दी',
    locale: 'hi-IN',
    direction: 'ltr',
    geminiInstruction: 'Hindi using Devanagari script',
  },
  {
    code: 'mr',
    label: 'Marathi',
    nativeName: 'मराठी',
    locale: 'mr-IN',
    direction: 'ltr',
    geminiInstruction: 'Marathi using Devanagari script',
  },
]);

export function resolveLanguageCode(raw) {
  if (typeof raw !== 'string') return 'en';
  const normalized = raw.trim().toLowerCase().slice(0, 2);
  return SUPPORTED_LANGUAGE_CODES.includes(normalized) ? normalized : 'en';
}

export function getGeminiLanguageInstruction(raw) {
  const code = resolveLanguageCode(raw);
  return SUPPORTED_LANGUAGES.find((l) => l.code === code)?.geminiInstruction || 'English';
}
