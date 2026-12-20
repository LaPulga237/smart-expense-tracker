// Vercel serverless function entry point.
// Re-exports the Express app bundled from server/src/app.ts during `npm run build`.
// Does not call app.listen() or mount express.static().
import app from '../dist-server/api.js';

export default app;
