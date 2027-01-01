import { SupportedLanguage } from '../models/authenticated-user.model';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeName: string;
  locale: string;
  direction: 'ltr';
}

export const SUPPORTED_LANGUAGES: readonly LanguageOption[] = Object.freeze([
  { code: 'en', label: 'English', nativeName: 'English', locale: 'en-IN', direction: 'ltr' },
  { code: 'hi', label: 'Hindi', nativeName: 'हिन्दी', locale: 'hi-IN', direction: 'ltr' },
  { code: 'mr', label: 'Marathi', nativeName: 'मराठी', locale: 'mr-IN', direction: 'ltr' },
]);

export function resolveSupportedLanguage(raw: string | null | undefined): SupportedLanguage | null {
  if (!raw || typeof raw !== 'string') return null;
  const prefix = raw.trim().toLowerCase().slice(0, 2);
  if (prefix === 'en' || prefix === 'hi' || prefix === 'mr') {
    return prefix;
  }
  return null;
}
