# SoilSync Internationalization Architecture (Phase 16)

SoilSync supports runtime language switching across **English (`en`)**, **Hindi (`hi`)**, and **Marathi (`mr`)** without page reloads or form resets. A fresh visit starts in English, regardless of browser locale.

## Core Design

1. **Centralized Language Config**:
   - Frontend: `frontend/src/app/core/i18n/language.config.ts` (`SUPPORTED_LANGUAGES`, `resolveSupportedLanguage`).
   - Backend: `backend/src/shared/localization/language.config.js` (`SUPPORTED_LANGUAGE_CODES`, `resolveLanguageCode`, `getGeminiLanguageInstruction`).
2. **Runtime Signal-Driven Service (`LanguageService`)**:
   - Loads `/i18n/{lang}.json` on demand, caches dictionaries in memory, and falls back to `en.json` for missing keys or network errors.
   - Updates `document.documentElement.lang` (`en`, `hi`, `mr`) and `dir="ltr"`.
   - Preference priority: Explicit UI selection > Authenticated profile `preferredLanguage` > `localStorage` guest selection > `'en'`.
3. **Independent Document vs Output Languages**:
   - Changing the website language translates UI labels, chemical display names (`chemicals.<key>`), and error codes without altering original OCR text, canonical parameter keys, or numeric measurements.

## Page content

Use the `t` pipe for semantic keys and placeholder interpolation. The `localize` pipe looks up existing English labels, including question bank options and component data, in the active dictionary. Unknown text stays unchanged. Dates use the selected Indian locale. UI translations run locally after dictionary loading. Existing messages and user-entered text keep their original wording. New chat replies default to the selected language.

## Current and saved reports

For Hindi and Marathi, the results page requests a display translation via `POST /api/recommendations/translate`. Supply `language` and exactly one of `analysisId` or `reportId`. The endpoint uses the existing session and request protections and checks ownership before reading the snapshot. It accepts no client-supplied prose.

This step uses the configured Gemini API and consumes quota. It sends selected explanation, precaution, warning and fertilizer guidance text, which may include field details mentioned within the prose. It excludes the upload, structured farmer profile and chat history. The server masks numeric measurements and checks that the response preserves the placeholders in order before restoring the original values.

The open results component reuses successful translations per snapshot and language. Switching to English uses the original. If translation fails or the provider is disabled, the original text remains visible with a notice. Translation does not update the saved report, calculations or PDF.
