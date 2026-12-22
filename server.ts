import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import storeHandler from './api/store.ts';
import ordersHandler from './api/orders.ts';
import authHandler from './api/auth.ts';
import adminHandler from './api/admin.ts';
import { createSiteExportZip } from './lib/siteZipExport.ts';

async function startServer() {
  const app = express();
  const port = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  app.all('/api/store', (req, res) => {
    void storeHandler(req, res);
  });
  app.all('/api/orders', (req, res) => {
    void ordersHandler(req, res);
  });
  app.all('/api/auth', (req, res) => {
    void authHandler(req, res);
  });
  app.all('/api/admin', (req, res) => {
    void adminHandler(req, res);
  });
  app.get('/api/export-site', (_req, res) => {
    try {
      const { buffer, fileCount } = createSiteExportZip(process.cwd());
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader(
        'Content-Disposition',
        'attachment; filename="mostafa-magic-website.zip"'
      );
      res.setHeader('X-Export-File-Count', String(fileCount));
      res.setHeader('Cache-Control', 'no-store');
      res.status(200).send(buffer);
    } catch {
      res.status(500).json({ error: 'تعذر إنشاء أرشيف الموقع' });
    }
  });

  if (!isProd) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.use((_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`Mostafa Magic server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error(err);
  process.exit(1);
});
