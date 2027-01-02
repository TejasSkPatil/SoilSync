import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SupportedLanguage } from '../models/authenticated-user.model';
import { SUPPORTED_LANGUAGES, resolveSupportedLanguage } from './language.config';

const STORAGE_KEY = 'soilsync_lang';

type TranslationDict = Record<string, unknown>;

@Injectable({
  providedIn: 'root',
})
export class LanguageService {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly cache = new Map<SupportedLanguage, TranslationDict>();
  private readonly inflight = new Map<SupportedLanguage, Promise<TranslationDict>>();

  private readonly currentLangSignal = signal<SupportedLanguage>('en');
  private readonly translationsSignal = signal<TranslationDict>({});
  private readonly fallbackSignal = signal<TranslationDict>({});
  private explicitSelection = false;

  readonly currentLanguage = this.currentLangSignal.asReadonly();
  readonly translations = this.translationsSignal.asReadonly();
  readonly supportedLanguages = SUPPORTED_LANGUAGES;

  readonly currentLocale = computed(
    () => SUPPORTED_LANGUAGES.find((l) => l.code === this.currentLangSignal())?.locale ?? 'en-IN',
  );

  // Build the lookup once per dictionary change, including data-driven labels
  // that arrive from the question bank and the soil parameter registry.
  private readonly displayText = computed(() => {
    const labels = new Map<string, string>();
    const index = (source: TranslationDict, translated: TranslationDict) => {
      for (const [key, text] of Object.entries(source)) {
        const target = translated[key];
        if (typeof text === 'string' && typeof target === 'string' && target.trim()) {
          labels.set(text.toLowerCase(), target);
        } else if (text && target && typeof text === 'object' && typeof target === 'object') {
          index(text as TranslationDict, target as TranslationDict);
        }
      }
    };
    index(this.fallbackSignal(), this.translationsSignal());
    return labels;
  });

  localize(value: unknown): string {
    const text = value == null ? '' : String(value);
    if (!text || this.currentLanguage() === 'en') return text;
    const key = text.trim().replace(/\s+/g, ' ').toLowerCase();
    const labels = this.displayText();
    const known = labels.get(key) ?? labels.get(key.replaceAll('_', ' '));
    if (known) return known;
    const area = text.match(/^([0-9.,]+) (acres?|hectares?)$/i);
    if (area) return area[1] + ' ' + this.localize(area[2]);
    const limit = text.match(/^(?:Value )?cannot (be less than|exceed) (-?[\d.]+)\.$/i);
    if (limit) {
      const template = labels.get('value cannot ' + limit[1].toLowerCase() + ' {{value}}.');
      return template?.replace('{{value}}', limit[2]) ?? text;
    }
    const upload = text.match(/^Uploading document (\(\d+%\))$/);
    if (upload) return this.localize('Uploading document') + ' ' + upload[1];
    const sample = text.match(/^Switched to Sample (\d+)\.$/);
    if (sample) return labels.get('switched to sample {{value}}.')?.replace('{{value}}', sample[1]) ?? text;
    const detail = text.match(/^(.+?) (\([^()]+\)\.)$/);
    if (detail && labels.has(detail[1].toLowerCase())) return this.localize(detail[1]) + ' ' + detail[2];
    const colon = text.indexOf(': ');
    if (colon > 0 && labels.has(key.slice(0, colon))) {
      return this.localize(text.slice(0, colon)) + ': ' + this.localize(text.slice(colon + 2));
    }
    return text;
  }

  constructor() {
    const initial = this.resolveInitialLanguage();
    this.currentLangSignal.set(initial);
    this.applyDocumentLanguage(initial);
    void this.loadTranslations('en').then((enDict) => {
      this.fallbackSignal.set(enDict);
      if (this.currentLangSignal() === 'en') {
        this.translationsSignal.set(enDict);
      }
    });
    if (initial !== 'en') {
      void this.loadTranslations(initial).then((dict) => {
        if (this.currentLangSignal() === initial) {
          this.translationsSignal.set(dict);
        }
      });
    }
  }

  getCurrentLanguage(): SupportedLanguage {
    return this.currentLangSignal();
  }

  getSupportedLanguages() {
    return SUPPORTED_LANGUAGES;
  }

  getCurrentLocale(): string {
    return this.currentLocale();
  }

  async setLanguage(language: string, { explicit = true } = {}): Promise<SupportedLanguage> {
    const resolved = resolveSupportedLanguage(language) ?? 'en';
    if (explicit) {
      this.explicitSelection = true;
      this.persistGuestLanguage(resolved);
    }
    this.currentLangSignal.set(resolved);
    this.applyDocumentLanguage(resolved);

    const dict = await this.loadTranslations(resolved);
    if (this.currentLangSignal() === resolved) {
      this.translationsSignal.set(dict);
    }
    return resolved;
  }

  async syncAuthenticatedPreference(preferredLanguage: string | null | undefined): Promise<void> {
    if (this.explicitSelection) return;
    const resolved = resolveSupportedLanguage(preferredLanguage);
    if (resolved && resolved !== this.currentLangSignal()) {
      await this.setLanguage(resolved, { explicit: false });
    }
  }

  translate(key: string, params?: Record<string, string | number>): string {
    const value =
      this.lookupNested(this.translationsSignal(), key) ??
      this.lookupNested(this.fallbackSignal(), key) ??
      key;

    if (!params) return value;
    return value.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, token) =>
      params[token] !== undefined ? String(params[token]) : `{{${token}}}`,
    );
  }

  async loadTranslations(language: SupportedLanguage): Promise<TranslationDict> {
    const cached = this.cache.get(language);
    if (cached) return cached;

    const existing = this.inflight.get(language);
    if (existing) return existing;

    const request = this.fetchDictionary(language)
      .then((dict) => {
        this.cache.set(language, dict);
        this.inflight.delete(language);
        return dict;
      })
      .catch(() => {
        this.inflight.delete(language);
        return this.fallbackSignal();
      });

    this.inflight.set(language, request);
    return request;
  }

  private async fetchDictionary(language: SupportedLanguage): Promise<TranslationDict> {
    if (!this.http) return {};
    return firstValueFrom(this.http.get<TranslationDict>(`/i18n/${language}.json`));
  }

  private resolveInitialLanguage(): SupportedLanguage {
    if (typeof localStorage !== 'undefined') {
      const saved = resolveSupportedLanguage(localStorage.getItem(STORAGE_KEY));
      if (saved) return saved;
    }
    return 'en';
  }

  private persistGuestLanguage(lang: SupportedLanguage): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(STORAGE_KEY, lang);
    }
  }

  private applyDocumentLanguage(lang: SupportedLanguage): void {
    if (typeof document !== 'undefined' && document.documentElement) {
      document.documentElement.lang = lang;
      document.documentElement.dir = 'ltr';
    }
  }

  private lookupNested(dict: TranslationDict, key: string): string | null {
    const parts = key.split('.');
    let curr: unknown = dict;
    for (const part of parts) {
      if (!curr || typeof curr !== 'object' || !(part in curr)) {
        return null;
      }
      curr = (curr as Record<string, unknown>)[part];
    }
    return typeof curr === 'string' && curr.trim().length > 0 ? curr : null;
  }
}
