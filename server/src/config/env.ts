import crypto from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config();

// Ephemeral fallback avoids hardcoding secrets when JWT_SECRET isn't configured in preview.
const ephemeralJwtSecret = crypto.randomBytes(32).toString('hex');

export const env = {
  PORT: Number(process.env.PORT) || 3000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  MONGODB_URI: (process.env.MONGODB_URI || '').trim(),
  JWT_SECRET: (process.env.JWT_SECRET || '').trim() || ephemeralJwtSecret,
  GEMINI_API_KEY: (process.env.GEMINI_API_KEY || '').trim(),
  APP_URL: (process.env.APP_URL || '').trim(),
  IS_PROD: process.env.NODE_ENV === 'production',
  COOKIE_NAME: 'fintrack_token',
};
