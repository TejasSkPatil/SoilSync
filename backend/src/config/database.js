import mongoose from 'mongoose';
import { envConfig } from './environment.js';
import { logger } from './logger.js';

let listenersRegistered = false;

export function buildMongoConnectOptions(config = envConfig) {
  const options = {
    maxPoolSize: config.mongodbMaxPoolSize,
    minPoolSize: config.mongodbMinPoolSize,
    serverSelectionTimeoutMS: config.mongodbServerSelectionTimeoutMs,
  };
  if (config.mongodbDbName) {
    options.dbName = config.mongodbDbName;
  }
  return options;
}

function registerConnectionListeners() {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;
  mongoose.connection.on('disconnected', () => {
    logger.warn('MongoDB connection disconnected');
  });
  mongoose.connection.on('error', (error) => {
    logger.error('MongoDB connection error', { name: error?.name || 'MongoError' });
  });
}

export async function connectDatabase() {
  if (!envConfig.hasMongoUri) {
    logger.warn('MONGODB_URI is not configured; skipping database connection');
    return { connected: false, reason: 'not_configured' };
  }

  registerConnectionListeners();

  try {
    await mongoose.connect(envConfig.mongodbUri, buildMongoConnectOptions());
    await mongoose.connection.db.admin().ping();
    logger.info('Connected to MongoDB Atlas and verified with ping');
    return { connected: true };
  } catch (error) {
    logger.error('Failed to connect to MongoDB Atlas', {
      error: error.name || 'ConnectionError',
    });
    return { connected: false, reason: 'connection_error' };
  }
}

export async function checkDatabaseHealth() {
  if (!envConfig.hasMongoUri) {
    return {
      status: 'not_configured',
      connected: false,
      ping: false,
      message: 'Database URI is not configured',
    };
  }

  if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
    return {
      status: 'disconnected',
      connected: false,
      ping: false,
      message: 'Database is not connected',
    };
  }

  try {
    await mongoose.connection.db.admin().ping();
    return {
      status: 'connected',
      connected: true,
      ping: true,
      message: 'Database connection is healthy',
    };
  } catch {
    return {
      status: 'unhealthy',
      connected: false,
      ping: false,
      message: 'Database ping failed',
    };
  }
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
    logger.info('Disconnected from MongoDB');
  }
}
