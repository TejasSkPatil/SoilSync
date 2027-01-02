# MongoDB Atlas Free-Tier Setup Guide (Phase 18.2)

- **Tier:** `M0` Free (`512 MB` storage including indexes, `500` max connections, `~100 ops/sec`, `10 GB` in/out per 7 days, no expiration, pauses after `30` days of zero connections).
- **Cost:** **₹0 / month** (never enable paid backups, billing, or dedicated M10+ tiers unless scaling intentionally).
- **Database Name:** `soilsync` (isolates SoilSync collections from `test` or other cluster databases).
- **User Permissions:** Create a dedicated database user with `readWrite` on the `soilsync` database only (avoid `atlasAdmin` for application traffic).
- **Backup Limitations:** Atlas M0 does not include automated continuous cloud backups; export non-sensitive schemas/fixtures using `mongodump --db soilsync` locally when needed.
