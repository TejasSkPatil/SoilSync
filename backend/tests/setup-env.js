// dotenv preserves existing variables. Keep the regular suite offline even on
// developer machines with working credentials in the root .env or shell.
process.env.MONGODB_URI = '';
process.env.GEMINI_API_KEY = '';
process.env.Gemini_APi_KEY = '';
if (process.env.RUN_LIVE_NVIDIA_TESTS !== 'true') {
  process.env.NVIDIA_API_KEY = '';
}
