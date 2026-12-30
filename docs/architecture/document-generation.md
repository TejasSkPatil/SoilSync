# SoilSync PDF Document Generation Architecture

- **Engine:** `pdfkit` (`backend/src/modules/documents/providers/pdf.provider.js` + `templates/soil-analysis-report/report-template.js`).
- **Concurrency & Timeouts:** Bounded by `PDF_MAX_CONCURRENT_JOBS` (default `2`) and `PDF_GENERATION_TIMEOUT_MS` (default `30000` ms).
- **Immutability & Offline Safety:** PDFs are rendered exclusively from stored `Report` snapshots or trusted `ANL-*` handles. Neither Gemini AI nor FastAPI ML is called during PDF rendering.
- **Security:** All user-entered text is sanitized and rendered as plain text (no HTML evaluation), private cache headers (`Cache-Control: private, no-store, max-age=0`) and `X-Content-Type-Options: nosniff` are set, and safe server-generated filenames (`SoilSync_<Crop>_<ReportID>_<AnalysisDate>.pdf`) prevent path traversal.
- **Sample Output:** Run `npm run pdf:sample` to generate a privacy-safe demonstration PDF at `docs/pdf/samples/SoilSync_Sample_Demonstration_Report.pdf`.
