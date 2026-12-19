import mongoose from 'mongoose';
import { env } from './env';

export type DbMode = 'mongodb' | 'local';

let activeMode: DbMode = 'local';

export function getDbMode(): DbMode {
  return activeMode;
}

export function normalizeMongoUri(raw: string): string {
  let value = raw.trim();
  // Strip accidental "MONGODB_URI=" prefix when pasted from a .env snippet
  if (/^MONGODB_URI\s*=/i.test(value)) {
    value = value.replace(/^MONGODB_URI\s*=\s*/i, '').trim();
  }
  // Strip matching surrounding single or double quotes
  if (
    (value.startsWith('"') && value.endsWith('"')) ||
    (value.startsWith("'") && value.endsWith("'"))
  ) {
    value = value.slice(1, -1).trim();
  }
  return value;
}

export function validateMongoUri(uri: string): { valid: boolean; reason?: string } {
  if (!uri) {
    return { valid: false, reason: 'MONGODB_URI is not set.' };
  }
  if (/MY_MONGODB|YOUR_MONGODB|EXAMPLE|<user>|<password>|<cluster>/i.test(uri)) {
    return { valid: false, reason: 'MONGODB_URI still contains a placeholder value.' };
  }
  if (!/^mongodb(\+srv)?:\/\//.test(uri)) {
    return {
      valid: false,
      reason: 'MONGODB_URI must start with "mongodb://" or "mongodb+srv://".',
    };
  }
  try {
    // Reject obvious structural issues before handing to Mongoose
    const protocolRemoved = uri.replace(/^mongodb(\+srv)?:\/\//, '');
    if (!protocolRemoved || protocolRemoved.startsWith('/')) {
      return { valid: false, reason: 'MONGODB_URI is missing the cluster host.' };
    }
    return { valid: true };
  } catch {
    return { valid: false, reason: 'MONGODB_URI format is invalid.' };
  }
}

export async function connectDatabase(): Promise<DbMode> {
  const uri = normalizeMongoUri(env.MONGODB_URI);
  const check = validateMongoUri(uri);

  if (!check.valid) {
    activeMode = 'local';
    if (uri) {
      console.warn(
        `[DB] ${check.reason} Using server-side persistent local store until a valid MongoDB Atlas URI is configured.`
      );
    } else {
      console.log('[DB] MONGODB_URI not set — running with server-side persistent local store.');
    }
    return activeMode;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    activeMode = 'mongodb';
    console.log('[DB] Connected to MongoDB via Mongoose.');
    return activeMode;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    activeMode = 'local';
    console.warn(
      `[DB] Could not connect to MongoDB Atlas (${message}). Using server-side persistent local store. Verify your URI format, URL-encoded password, and MongoDB Atlas IP access list.`
    );
    return activeMode;
  }
}
