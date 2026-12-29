import { envConfig } from '../config/env.js';
import { checkDatabaseHealth } from '../config/database.js';
import { checkMlServiceHealth } from '../services/mlService.js';

export function getHealth(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'soilsync-backend',
    environment: envConfig.nodeEnv,
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
  });
}

export async function getDatabaseHealth(req, res) {
  const dbHealth = await checkDatabaseHealth();
  const statusCode = dbHealth.connected ? 200 : 503;
  res.status(statusCode).json({
    service: 'mongodb',
    ...dbHealth,
    timestamp: new Date().toISOString(),
  });
}

export async function getMlHealth(req, res) {
  const mlHealth = await checkMlServiceHealth();
  const statusCode = mlHealth.reachable ? 200 : 503;
  res.status(statusCode).json({
    service: 'soilsync-ml',
    ...mlHealth,
    timestamp: new Date().toISOString(),
  });
}
