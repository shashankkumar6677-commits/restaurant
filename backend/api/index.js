import 'dotenv/config';
import { connectDB } from '../src/config/db.js';
import { createApp } from '../src/app.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    await connectDB();
    return await new Promise((resolve, reject) => {
      res.once('finish', resolve);
      res.once('close', resolve);
      res.once('error', reject);
      app(req, res);
    });
  } catch (err) {
    console.error('Serverless handler error:', err);
    if (!res.headersSent) {
      return res.status(500).json({
        status: 'error',
        message: err.message || 'Database connection failed',
        hasMongoUri: Boolean(process.env.MONGODB_URI),
      });
    }
  }
}
