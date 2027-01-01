# Multilingual PDF Setup (Phase 16)

`GET /api/documents/reports/:reportId/pdf?lang=en|hi|mr` and `POST /api/documents/analysis/:analysisId/pdf` accept `lang` (`en`, `hi`, `mr`) and pass localized headings (`backend/src/shared/localization/pdf-labels.js`) to the PDF generator without modifying numeric quantities or chemical symbols.

## Devanagari Font Requirement

PDFKit's built-in Helvetica font supports Latin characters only. To render Hindi and Marathi Devanagari glyphs in exported PDFs without square boxes:

1. Bundle an open-licensed Devanagari TrueType font such as **Noto Sans Devanagari** (`NotoSansDevanagari-Regular.ttf`, SIL OFL) in `backend/assets/fonts/`.
2. Register that font in `backend/src/modules/documents/providers/pdf.provider.js` when `language` is `hi` or `mr`, and visually inspect exported Hindi/Marathi PDFs for conjunct shaping and table wrapping.
