import app from './app.js';
import { connectDatabase, disconnectDatabase, envConfig, logger } from './config/index.js';

let server;

async function startServer() {
  await connectDatabase();

  server = app.listen(envConfig.port, '0.0.0.0', () => {
    logger.info(`SoilSync backend listening on port ${envConfig.port}`, {
      env: envConfig.nodeEnv,
      mlServiceUrl: envConfig.mlServiceUrl,
      geminiConfigured: envConfig.hasGeminiKey,
      maxUploadSizeMb: envConfig.maxUploadSizeMb,
      maxPdfPages: envConfig.maxPdfPages,
    });
  });
}

async function shutdown(signal) {
  logger.info(`Received ${signal}, shutting down gracefully...`);

  if (server) {
    await new Promise((resolve) => {
      server.close(() => {
        logger.info('HTTP server closed');
        resolve();
      });
    });
  }

  await disconnectDatabase();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((err) => {
  logger.error('Failed to start server', { error: err.message });
  process.exit(1);
});
