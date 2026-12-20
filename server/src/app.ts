import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { connectDatabase } from './config/db';
import { csrfProtection } from './middleware/auth';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import apiRoutes from './routes';

export function createApp() {
  const app = express();

  // Trust reverse proxy headers (Cloud Run / nginx) for accurate IP rate limiting & HTTPS host checks
  app.set('trust proxy', 1);

  // Disable frameguard & CSP defaults that would block AI Studio iframe preview
  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
    })
  );

  // Allow reasonable payload size for base64 receipt & avatar image uploads (<= 2MB images)
  app.use(express.json({ limit: '4mb' }));
  app.use(express.urlencoded({ extended: true, limit: '4mb' }));
  app.use(cookieParser());

  // Global API rate limit
  app.use(
    '/api',
    rateLimit({
      windowMs: 60 * 1000,
      max: 240,
      standardHeaders: true,
      legacyHeaders: false,
      message: { error: 'Rate limit exceeded. Please try again in a moment.' },
    })
  );

  // Ensure MongoDB connection is initialized in serverless environments (no-op once connected)
  app.use('/api', async (_req, _res, next) => {
    try {
      await connectDatabase();
      next();
    } catch (err) {
      next(err);
    }
  });

  app.use('/api', csrfProtection, apiRoutes);
  app.use('/api/*', notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp();

export default app;
