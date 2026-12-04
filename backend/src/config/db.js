import mongoose from 'mongoose';

const globalCache = globalThis.__malabarMongoose || {
  conn: null,
  promise: null,
};
globalThis.__malabarMongoose = globalCache;

/**
 * Connect Mongoose to MongoDB, explicitly targeting the `food` database
 * required by the CSE 3395 specification unless overridden by MONGODB_DB.
 * Safely reconnects if a frozen serverless container's socket dropped.
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  // If the socket dropped (readyState 0/3) after an earlier connect, clear the stale promise
  if (mongoose.connection.readyState !== 2) {
    globalCache.promise = null;
  }

  if (!globalCache.promise) {
    const dbName = process.env.MONGODB_DB || 'food';
    globalCache.promise = mongoose
      .connect(uri, {
        dbName,
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 4500,
        socketTimeoutMS: 20000,
      })
      .then((m) => {
        globalCache.conn = m.connection;
        return m.connection;
      })
      .catch((err) => {
        globalCache.promise = null;
        throw err;
      });
  }

  return globalCache.promise;
}
