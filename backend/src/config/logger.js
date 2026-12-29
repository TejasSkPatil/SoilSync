const formatTimestamp = () => new Date().toISOString();

export const logger = {
  info(message, meta = {}) {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.log(`[${formatTimestamp()}] INFO: ${message}${metaStr}`);
  },
  warn(message, meta = {}) {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.warn(`[${formatTimestamp()}] WARN: ${message}${metaStr}`);
  },
  error(message, meta = {}) {
    const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
    console.error(`[${formatTimestamp()}] ERROR: ${message}${metaStr}`);
  },
};
