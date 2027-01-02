# SoilSync — Viva Voce Questions & Answers

1. **What is SoilSync?**  
   An AI-assisted soil analysis and fertilizer recommendation web platform built for Indian farmers using Angular, Express, MongoDB, Gemini AI, FastAPI, and a deterministic agronomic engine.
2. **Why doesn't SoilSync let Gemini calculate fertilizer doses directly?**  
   LLMs can hallucinate numbers. SoilSync restricts Gemini to document extraction, optional question phrasing, and farmer-friendly explanations, while the deterministic Phase 6 engine computes all dosages.
3. **What happens if Gemini or FastAPI ML is offline?**  
   Manual entry, deterministic questionnaire rules, deterministic agronomic calculations, and template explanations continue working without fabricating AI/ML outputs.
4. **How are soil test units handled?**  
   `unit-converter.js` uses exact constants (`1 acre = 0.40468564224 ha`, `P -> P2O5`, `K -> K2O`). Missing measurements stay `null`/unavailable and are never converted to `0`.
5. **How does anonymous report ownership work without login?**  
   The backend issues a random session token in an HTTP-only `soilsync_sid` cookie (`SameSite=Lax`, `Secure` in production) and stores only its SHA-256 hash in `anonymous_sessions`.
6. **Why does `POST /api/reports` require an `analysisId` instead of trusting browser JSON?**  
   To prevent clients from tampering with fertilizer doses or approval status. Reports are saved from trusted server-generated `ANL-*` handles.
7. **Why are historical reports stored as immutable snapshots?**  
   So viewing or downloading a past report reproduces the exact measurements, guideline version, and recommendations from the original analysis date, even if guidelines or AI models change later.
8. **How is PDF generation implemented?**  
   Using `pdfkit` in `backend/src/modules/documents/` with bounded concurrency, timeouts, repeating table headers, and zero runtime browser dependencies.
9. **How did you optimize the Angular bundle size?**  
   By dynamically importing `chart.js` inside `ChartContainerComponent`, reducing the initial bundle from `651.23 kB` to `425.99 kB`.
10. **What prevents a user from accessing another user's saved report?**  
    Every report query filters by `ownerId` derived from the verified session cookie and returns `404 REPORT_NOT_FOUND` for both missing and unauthorized IDs.
11. **Why do `maharashtra-maize-mpkv-v1` and `maharashtra-wheat-mpkv-v1` show `needs_review`?**  
    They are marked `pending_review` until an independent qualified agronomist signs off, preventing unverified doses from being released as actionable guidance.
12. **How are duplicate saves prevented on double-click or retry?**  
    Via client-generated `idempotencyKey` backed by a partial unique index `{ ownerId: 1, idempotencyKey: 1 }` in MongoDB.
13. **How is upload security enforced?**  
    Uploaded files are processed in memory with size limits, magic-byte verification (`file-type`), PDF page limits, and image dimension checks.
14. **How does Docker Compose connect the services?**  
    Nginx (`frontend:4200`) proxies `/api/*` to `backend:5000`, which calls `http://ml-service:8000` over the internal `soilsync-net` bridge network.
15. **What is required before live production deployment?**  
    Provisioning `MONGODB_URI`, `GEMINI_API_KEY`, HTTPS (`CLIENT_URL`), a trained ML `.joblib` artifact (optional), and agronomist sign-off for actionable regional guidelines.
