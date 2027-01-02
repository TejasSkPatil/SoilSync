# Adding a New Language to SoilSync

1. Add the language code and metadata to `SUPPORTED_LANGUAGES` in `frontend/src/app/core/i18n/language.config.ts` and `backend/src/shared/localization/language.config.js`.
2. Add the language code to `preferredLanguage` enum in `backend/src/modules/users/user.model.js`, `user.routes.js`, and `frontend/src/app/core/models/authenticated-user.model.ts`.
3. Create `frontend/public/i18n/<lang>.json` matching every key and `{{placeholder}}` in `frontend/public/i18n/en.json`.
4. Add `<lang>` PDF labels to `backend/src/shared/localization/pdf-labels.js`.
5. Run `npm --prefix frontend run check:i18n` to verify completeness and placeholder parity.

6. For data-driven labels, include the exact English source in the English dictionary and supply the same key in every locale. Use `t` with named placeholders for sentences containing user data.
7. Extend the report translation service language types, server language enum, prompt and script validation for the new locale. Test switching on an already filled form and on both current and saved results. Check that original measurements and user input survive a round trip to English.
