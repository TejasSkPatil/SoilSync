import mongoose from 'mongoose';
import { envConfig } from './environment.js';
import { logger } from './logger.js';

export async function connectDatabase() {
  if (!envConfig.hasMongoUri) {
    logger.warn('MONGODB_URI is not configured; skipping database connection');
    return { connected: false, reason: 'not_configured' };
  }

  try {
    await mongoose.connect(envConfig.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    await mongoose.connection.db.admin().ping();
    logger.info('Connected to MongoDB Atlas and verified with ping');
    return { connected: true };
  } catch (error) {
    logger.error('Failed to connect to MongoDB Atlas', {
      error: error.message,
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
