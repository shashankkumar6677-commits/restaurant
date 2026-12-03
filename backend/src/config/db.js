import mongoose from 'mongoose';

let connectionPromise = null;

/**
 * Connect Mongoose to MongoDB, explicitly targeting the `food` database
 * required by the CSE 3395 specification unless overridden by MONGODB_DB.
 * Reuses an active connection/promise across serverless invocations.
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required');
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (!connectionPromise) {
    const dbName = process.env.MONGODB_DB || 'food';
    connectionPromise = mongoose
      .connect(uri, {
        dbName,
        serverSelectionTimeoutMS: 8000,
      })
      .then(() => mongoose.connection)
      .catch((err) => {
        connectionPromise = null;
        throw err;
      });
  }

  return connectionPromise;
}
