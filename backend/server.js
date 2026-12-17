import 'dotenv/config';

import app from './src/app.js';
import connectDB from './src/config/db.config.js';
import whatsappPool from './src/services/whatsappPool.service.js';
import { syncExistingCustomCourses } from './src/controllers/course.controller.js';

const PORT = process.env.PORT || 5000;

// Connect to Database and start server
const startServer = async () => {
  try {
    await connectDB();
    // Synchronize & isolate institute-specific custom courses from global master catalogs
    syncExistingCustomCourses().catch((err) => {
      console.warn('[Course Sync] Startup sync warning:', err.message);
    });
    // Initialize WhatsApp connection pool workers
    whatsappPool.initialize().catch((err) => {
      console.error('[WhatsApp Pool] Initial boot error:', err.message);
    });
    app.listen(PORT, () => {
      console.log(`[Server] Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
    });
  } catch (error) {
    console.error(`[Server] Server start error: ${error.message}`);
    process.exit(1);
  }
};

startServer();
