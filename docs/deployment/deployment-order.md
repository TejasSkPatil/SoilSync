# Phased Deployment Order (Phases 18.2 – 18.7)

1. **Phase 18.2 — MongoDB Atlas Production Configuration**
   - Create M0 Free cluster (`512 MB`), dedicated `soilsync` database, least-privilege app user (`readWrite` on `soilsync` only), and restricted network access.
   - Output: `MONGODB_URI`.
2. **Phase 18.3 — Node.js Backend Hosting (`Render Free`)**
   - Connect `TejasSkPatil/SoilSync` via `render.yaml` (`rootDir: backend`, `npm ci`, `npm start`, health check `/api/health/live`).
   - Enter `MONGODB_URI`, `GEMINI_API_KEY`, `OCR_ENABLED=false`, `ENABLE_ML_ASSISTANCE=false`, and temporary `CLIENT_URL`.
   - Output: `https://<backend>.onrender.com`.
3. **Phase 18.4 — Optional OCR & ML Service Hosting**
   - *OCR (Optional):* Deploy `ocr-service/` Docker container to a **private** Hugging Face Space (`16 GB` RAM CPU Basic) with service-to-service auth, then set `OCR_ENABLED=true` and `OCR_SERVICE_URL` on Render.
   - *ML Service:* **Skip** until Phase 15 produces a trained model artifact (`ENABLE_ML_ASSISTANCE=false`).
4. **Phase 18.5 — Angular Frontend Hosting (`Cloudflare Pages` or `Vercel Hobby`)**
   - Build `frontend/` (`npm ci && npm run build`, output `dist/frontend/browser`).
   - Configure `/api/*` proxy rewrite to `https://<backend>.onrender.com` and SPA fallback (`/* /index.html 200`).
   - Output: `https://<frontend-domain>`.
5. **Phase 18.6 — Service Integration, HTTPS, CORS & Auth**
   - Update `CLIENT_URL` and `APP_PUBLIC_URL` on Render to `https://<frontend-domain>`.
   - Add `https://<frontend-domain>` to Google OAuth Authorized JavaScript Origins if `GOOGLE_CLIENT_ID` is configured.
6. **Phase 18.7 — Live E2E Testing & Monitoring**
   - Verify `/api/health/live`, `/api/health/ready`, registration/login, soil upload/manual entry, questionnaire, `/results`, and PDF download in a live browser.
