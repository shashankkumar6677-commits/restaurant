import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/authRoutes.js';
import menuRoutes from './routes/menuRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import { errorHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const corsOptions = {
    origin(origin, callback) {
      const cleanOrigin = origin ? origin.replace(/\/$/, '') : '';
      const isVercelApp = /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(cleanOrigin);
      if (
        !origin ||
        allowedOrigins.includes('*') ||
        allowedOrigins.includes(cleanOrigin) ||
        isVercelApp
      ) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  };

  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      service: 'malabar-counter-api',
      status: 'running',
      health: '/api/health',
    });
  });

  app.get('/api/health', (_req, res) => {
    const stateMap = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    res.json({
      status: 'ok',
      service: 'malabar-counter-api',
      database: mongoose.connection.name || 'food',
      collection: 'menu_data',
      mongoState: stateMap[mongoose.connection.readyState] || 'unknown',
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/menu', menuRoutes);
  app.use('/api/orders', orderRoutes);

  app.use((_req, res) => {
    res.status(404).json({ message: 'API route not found.' });
  });

  app.use(errorHandler);

  return app;
}

