import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import apiRoutes from './routes/index.js';
import errorHandler from './middlewares/error.middleware.js';
import { requestLogger } from './middlewares/logger.middleware.js';
import { getUploadsBaseDir } from './middlewares/upload.middleware.js';
import ApiError from './utils/apiError.js';
import connectDB from './config/db.config.js';

const app = express();

// Ensure Database Connection for Serverless / Standalone
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(new ApiError(500, `Database connection failed: ${err.message}`));
  }
});

// Middlewares
app.use(
  cors({
    origin: true,
    credentials: true,
  })
);
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Static file serving for uploads (/uploads/YYYY/MM/filename.jpg)
// 1. Primary storage on server disk (Webzu persistent storage or local dev)
const baseUploadsDir = getUploadsBaseDir();
app.use(
  '/uploads',
  express.static(baseUploadsDir, {
    etag: false,
    lastModified: false,
    maxAge: 0,
    setHeaders: (res) => {
      res.set('Access-Control-Allow-Origin', '*');
      res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.set('Pragma', 'no-cache');
      res.set('Expires', '0');
    },
  })
);

// 2. Fallback static serving from /tmp/uploads if fallback was used
if (process.platform !== 'win32') {
  app.use(
    '/uploads',
    express.static('/tmp/uploads', {
      etag: false,
      lastModified: false,
      maxAge: 0,
      setHeaders: (res) => {
        res.set('Access-Control-Allow-Origin', '*');
        res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
        res.set('Pragma', 'no-cache');
        res.set('Expires', '0');
      },
    })
  );
}

// 3. Fallback for legacy educationmasters.in repository
// IMPORTANT: Use 302 Temporary Redirect with strict NO-CACHE headers so browsers NEVER permanently cache missing uploads!
app.use('/uploads', (req, res) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  res.redirect(302, `https://educationmasters.in/uploads${req.url}`);
});

// Disable aggressive caching on all API endpoints so updates (e.g. image additions/edits) reflect immediately
app.use(['/apis', '/api'], (req, res, next) => {
  res.set('Cache-Control', 'no-cache, no-store, must-revalidate');
  res.set('Pragma', 'no-cache');
  res.set('Expires', '0');
  next();
});

// Unconditional Logging
app.use(morgan('dev'));
app.use(requestLogger);

// Root Backend Route
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'online',
    message: 'Welcome to Education Masters Backend API Server',
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    endpoints: {
      health: '/health',
      apis: '/apis',
      api: '/api',
      apiV1: '/api/v1',
      apisV1: '/apis/v1',
    },
  });
});

// Health Check Route
app.get('/health', (req, res) => {
  res.status(200).json({
    success: true,
    status: 'healthy',
    message: 'Education Masters Backend service is operational',
    timestamp: new Date().toISOString(),
    uptime: `${Math.floor(process.uptime())}s`,
  });
});

// API Routes (support both /api/v1 and /apis/v1)
app.use('/api/v1', apiRoutes);
app.use('/api', apiRoutes);
app.use('/apis/v1', apiRoutes);
app.use('/apis', apiRoutes);

// 404 Route Handler
app.use((req, res, next) => {
  next(new ApiError(404, `Route ${req.originalUrl} not found`));
});

// Central Error Handler
app.use(errorHandler);

export default app;
