# SoilSync Deployment Guide

## 1. Architecture Overview

SoilSync is packaged for a **same-origin** deployment topology:

```mermaid
flowchart LR
    B["Browser (HTTPS)"] -->|"Port 80/443"| NGX["Nginx + Angular SPA (frontend/Dockerfile)"]
    NGX -->|"/api/*"| BE["Express API (backend/Dockerfile:5000)"]
    BE -->|"Internal HTTP"| ML["FastAPI ML (ml-model/Dockerfile:8000)"]
    BE -->|"TLS"| MDB[("MongoDB Atlas")]
    BE -->|"HTTPS"| GEM["Google Gemini API"]
```

Using Nginx as a same-origin `/api/*` reverse proxy ensures HTTP-only `soilsync_sid` cookies, CSRF origin validation, and PDF downloads work seamlessly without cross-domain cookie issues.

## 2. Local Docker Compose Deployment

1. Copy `.env.example` to `.env` and set `MONGODB_URI` (or use `--profile local-db` for local MongoDB) and `GEMINI_API_KEY` (optional).
2. Validate and build containers:
   ```bash
   docker compose config --quiet
   docker compose build
   docker compose up -d
   ```
   To include a local MongoDB container:
   ```bash
   MONGODB_URI=mongodb://mongo:27017/soilsync docker compose --profile local-db up -d
   ```
3. Run smoke tests:
   ```bash
   SOILSYNC_BASE_URL=http://localhost:4200 node scripts/deployment/smoke-test.mjs
   ```

## 3. Cloud Hosting Prerequisites (Phase 10 External Blockers)

- **MongoDB Atlas:** Provision an Atlas cluster, create a least-privilege database user, configure network access, and set `MONGODB_URI`.
- **Gemini API:** Provision a `GEMINI_API_KEY` in Google AI Studio / Google Cloud and set it in backend environment secrets.
- **HTTPS & Domain:** Terminate TLS at the cloud load balancer/reverse proxy (`NODE_ENV=production` enables `Secure` cookies) and set `CLIENT_URL` to the exact `https://` origin.
- **Agronomist Sign-Off:** Regional guidelines (`maharashtra-maize-mpkv-v1`, `maharashtra-wheat-mpkv-v1`) remain `pending_review` until signed off by a qualified agronomist.
