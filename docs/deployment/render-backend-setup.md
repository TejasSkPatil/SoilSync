# Render Backend Setup Guide (Phase 18.3 — ₹0 Free Tier)

> **Critical Root Directory Rule:** Keep **Root Directory** empty (repository root `.`), **not** `backend`. The backend imports `contracts/soil-parameters.json` from the repository root (`soil-parameter.registry.js`).

## Step-by-Step Beginner Setup (Manual or `render.yaml` Blueprint)

1. **Create Render Account:** Go to https://dashboard.render.com/register and sign in with GitHub (`TejasSkPatil`). No credit card is required for Free Web Services.
2. **Create Web Service:** Click **New +** -> **Web Service** -> select `TejasSkPatil/SoilSync`.
3. **Branch:** Select `release/soilsync-v1.0-rc1` (or `main` once PR `#2` is merged and Phase 18.1–18.3 commits are published to GitHub).
4. **Root Directory:** Leave **blank** (repository root `.`).
5. **Runtime:** `Node` (Node `22+` supported).
6. **Build Command:** `npm --prefix backend ci`
7. **Start Command:** `npm --prefix backend start` (`node src/server.js`)
8. **Instance Type:** Select **Free** (`512 MB` RAM, `0.1` vCPU, `750` hrs/month, `₹0/month`).
9. **Region:** Select **Singapore** (closest Render region to India & AWS Mumbai `ap-south-1`).
10. **Environment Variables:** Add the secrets and config from [render-environment-variables.md](./render-environment-variables.md) (do **not** manually set `PORT` — Render injects it automatically).
11. **Health Check Path:** Set to `/api/health/live`.
12. **Deploy & Verify:** Click **Create Web Service**, inspect build/runtime logs for `Connected to MongoDB Atlas and verified with ping` and `SoilSync backend listening on port ...`, then open `https://<your-service>.onrender.com/api/health/live` and `/api/health/ready`.
