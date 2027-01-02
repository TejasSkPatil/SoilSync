# Render + MongoDB Atlas Network Access (Phase 18.3)

1. **Why Atlas Needs Configuration:** Render Free web services do not provide a dedicated static outbound IP.
2. **Finding Render Outbound IPs:** In the Render Dashboard, open your service -> **Connect** / **Outbound** tab to inspect Render's published regional outbound IP ranges (if shown for your region).
3. **Atlas Network Access Steps:**
   - Open [MongoDB Atlas](https://cloud.mongodb.com/) -> **Network Access**.
   - Prefer adding Render's published outbound CIDR blocks for your selected region (e.g., Singapore).
   - If Render Free does not expose fixed CIDRs for your service, add `0.0.0.0/0` **only** alongside a strong random password and a `readWrite@soilsync`-only database user (`Cluster0`), and avoid storing real farmer PII on the free demo tier.
4. **Verification:** Visit `https://<your-service>.onrender.com/api/health/ready` and confirm `"databaseConnected": true` and `"databaseStatus": "connected"`.
