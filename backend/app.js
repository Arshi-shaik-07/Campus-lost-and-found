const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const path = require('path');

dotenv.config();

const app = express();

// Middleware
const allowedOrigins = process.env.CLIENT_URL
  ? process.env.CLIENT_URL.split(',').map((o) => o.trim()).filter(Boolean)
  : null;

app.use(
  cors({
    origin: allowedOrigins || true,
    credentials: true,
  })
);
app.use(express.json({ limit: '5mb' }));
app.use(express.urlencoded({ extended: true, limit: '5mb' }));

// Cached MongoDB connection (reused across serverless invocations)
let cachedPromise = null;

async function connectDB() {
  if (!process.env.MONGO_URI) {
    const err = new Error(
      'Database is not connected yet. Add MONGO_URI (your MongoDB Atlas connection string) in Vercel Environment Variables and redeploy.'
    );
    err.status = 503;
    throw err;
  }

  if (mongoose.connection.readyState === 1) return;

  if (!cachedPromise) {
    cachedPromise = mongoose
      .connect(process.env.MONGO_URI, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .catch((err) => {
        cachedPromise = null;
        throw err;
      });
  }

  await cachedPromise;
}

// Health check (works even before DB is configured)
app.get('/', (req, res) => {
  res.json({ message: 'Campus Lost and Found API is running.' });
});

app.get('/api/health', async (req, res) => {
  if (!process.env.MONGO_URI) {
    return res.status(503).json({
      status: 'degraded',
      db: 'not_configured',
      message: 'Add MONGO_URI in environment variables to connect MongoDB Atlas.',
    });
  }
  try {
    await connectDB();
    return res.json({ status: 'ok', db: 'connected' });
  } catch (err) {
    return res.status(503).json({
      status: 'degraded',
      db: 'disconnected',
      message: 'Could not connect to MongoDB. Check MONGO_URI and Atlas network access.',
    });
  }
});

// Static folder for locally uploaded images
if (!process.env.VERCEL) {
  app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
}

// Ensure DB is connected before hitting API routes
app.use('/api', async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    const status = err.status || 503;
    return res.status(status).json({
      message:
        err.status === 503
          ? err.message
          : 'Could not connect to MongoDB. Please verify MONGO_URI and Atlas Network Access.',
    });
  }
});

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/items', require('./routes/items'));
app.use('/api/claims', require('./routes/claims'));
app.use('/api/admin', require('./routes/admin'));
app.use('/api/notifications', require('./routes/notifications'));

// Unknown API route handler
app.use('/api/*', (req, res) => {
  res.status(404).json({ message: 'API endpoint not found.' });
});

// Global error handler (handles Multer upload errors & unexpected errors cleanly)
app.use((err, req, res, next) => {
  if (err && err.name === 'MulterError') {
    const msg =
      err.code === 'LIMIT_FILE_SIZE'
        ? process.env.VERCEL
          ? 'Image must be 3 MB or smaller.'
          : 'Image must be 5 MB or smaller.'
        : err.message;
    return res.status(400).json({ message: msg });
  }
  if (err && err.message && err.message.includes('Only image files')) {
    return res.status(400).json({ message: err.message });
  }
  console.error('Unhandled server error:', err);
  return res.status(500).json({ message: 'Internal server error.' });
});

module.exports = { app, connectDB };
