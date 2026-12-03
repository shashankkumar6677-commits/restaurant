import mongoose from 'mongoose';

/**
 * Connect Mongoose to MongoDB, explicitly targeting the `food` database
 * required by the CSE 3395 specification unless overridden by MONGODB_DB.
 */
export async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is required');
  }

  const dbName = process.env.MONGODB_DB || 'food';

  await mongoose.connect(uri, {
    dbName,
    serverSelectionTimeoutMS: 8000,
  });

  return mongoose.connection;
}

