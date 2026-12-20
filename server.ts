import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { connectDatabase } from './server/src/config/db';
import { env } from './server/src/config/env';
import app from './server/src/app';

async function startServer() {
  await connectDatabase();

  if (env.IS_PROD) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  } else {
    // Load Vite dynamically so production/serverless environments never import dev middleware.
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(env.PORT, '0.0.0.0', () => {
    console.log(`[FinTrack AI] Server listening on http://localhost:${env.PORT}`);
  });
}

// Skip calling app.listen() / express.static() when loaded by Vercel's Express runtime.
if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('[FinTrack AI] Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
