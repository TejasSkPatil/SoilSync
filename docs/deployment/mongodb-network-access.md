# MongoDB Atlas Network Access Strategy (Phase 18.2)

- **TLS:** Always enabled (`mongodb+srv://` enforces TLS; `backend/src/config/database.js` never disables certificate validation).
- **Render Free Tier Outbound IPs:** Render Free web services and MongoDB Atlas M0 shared clusters do **not** guarantee fixed static outbound/inbound IPs.
- **Recommended Network Access Rules:**
  - **Local Development:** Add only your current developer IP (`/32`) in Atlas **Network Access**.
  - **Render Production (Phase 18.3):** If Render's dynamic outbound IPs cannot be enumerated on the Free tier, either configure Render's published regional outbound CIDR blocks where available or temporarily permit `0.0.0.0/0` **paired with** a strong random database password, `readWrite@soilsync`-only least-privilege user, and TLS. Avoid leaving unrestricted `0.0.0.0/0` active on clusters holding real farmer PII; upgrade to Private Endpoints (`M10+`) before public production scale.
