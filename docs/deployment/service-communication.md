# Service Communication & Same-Origin Cookie Strategy (Phase 18.1)

## Communication Topology

```mermaid
sequenceDiagram
    participant Browser as Browser (Angular 22)
    participant Edge as Frontend Host (Cloudflare/Vercel)
    participant API as Render Express Backend
    participant DB as MongoDB Atlas M0
    participant AI as Gemini / NVIDIA / HF OCR

    Browser->>Edge: HTTPS /api/* (with SameSite=Lax cookies)
    Edge->>API: Proxy /api/* -> Render HTTPS
    API->>DB: Mongoose TLS query
    API->>AI: HTTPS + server-side API keys / auth
    AI-->>API: Structured extraction / explanation
    API-->>Edge: JSON / PDF stream
    Edge-->>Browser: Response
```

## Critical Findings from Code Inspection

1. **Relative API Base URL:** `frontend/src/environments/environment.ts` sets `apiUrl: '/api'`.
2. **`SameSite=Lax` Cookies:** `backend/src/modules/auth/services/session.service.js` (`soilsync_auth`) and `backend/src/modules/ownership/ownership.service.js` (`soilsync_sid`) both set `sameSite: 'lax'`.
3. **CORS Allowlist:** `backend/src/config/cors.js` allows `envConfig.clientUrl` with `credentials: true`.

### Recommended Production Routing
- Proxy `/api/*` from the frontend host to the Render backend URL so the browser stays **same-origin**:
  - **Vercel (`frontend/vercel.json`):** Add a rewrite `{ "source": "/api/:path*", "destination": "https://<your-render-service>.onrender.com/api/:path*" }` *before* the `"/(.*)" -> "/index.html"` SPA fallback once the Render URL is provisioned.
  - **Cloudflare Pages:** Add a minimal Pages Function under `functions/api/[[path]].js` forwarding `/api/*` to `https://<your-render-service>.onrender.com`.
- **Internal Service Protection:** Never expose `ocr-service` publicly without authentication. Use a private Hugging Face Space + service token or internal Render/VPC networking.
