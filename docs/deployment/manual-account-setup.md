# Manual Account Setup Guide (Phase 18.1)

No external accounts were created or modified during Phase 18.1. Create the following free accounts in order before Phase 18.2:

1. **MongoDB Atlas (Free M0)** — https://www.mongodb.com/cloud/atlas/register
   - Sign in, create a Free `M0` cluster in an India-adjacent region (e.g., AWS Mumbai `ap-south-1`), create a database user, and copy the `mongodb+srv://` connection string.
2. **Render (Free Web Service)** — https://dashboard.render.com/register
   - Sign in with GitHub (`TejasSkPatil`) and authorize read access to `TejasSkPatil/SoilSync` (no credit card required for Free Web Services).
3. **Cloudflare Pages** (https://dash.cloudflare.com/sign-up) **or Vercel** (https://vercel.com/signup)
   - Sign in with GitHub (`TejasSkPatil`) for frontend static hosting + `/api/*` proxy.
4. **Hugging Face (Optional — Only if enabling live cloud OCR)** — https://huggingface.co/join
   - Create a **private** Docker Space (`CPU Basic` `16 GB` RAM) for `ocr-service/`.
5. **Existing AI Keys (Reuse if already active)**
   - Google AI Studio (`GEMINI_API_KEY`): https://aistudio.google.com/
   - NVIDIA Build (`NVIDIA_API_KEY`, optional): https://build.nvidia.com/
   - Google Cloud Console (`GOOGLE_CLIENT_ID`, optional for Google Sign-In): https://console.cloud.google.com/
