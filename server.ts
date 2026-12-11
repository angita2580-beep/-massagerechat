import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { registerAdminAiRoutes } from './server/adminAi';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function detectImageExtension(buf: Buffer): 'jpg' | 'png' | 'webp' | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpg';
  // PNG: 89 50 4E 47
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'png';
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'webp';
  }
  return null;
}

async function startServer() {
  const app = express();
  const uploadsDir = path.resolve(__dirname, 'public', 'uploads');
  fs.mkdirSync(uploadsDir, { recursive: true });

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.use('/uploads', express.static(uploadsDir, { maxAge: '7d' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'serenespace-directory' });
  });

  app.use('/api/admin/ai', express.json({ limit: '1mb' }));
  registerAdminAiRoutes(app);

  app.post('/api/upload-photo', express.json({ limit: '12mb' }), (req, res) => {
    try {
      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
      const match = dataUrl.match(/^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
      if (!match) {
        res.status(400).json({ error: 'Allowed image formats: jpg, jpeg, png, webp.' });
        return;
      }

      const buffer = Buffer.from(match[2], 'base64');
      const maxBytes = 8 * 1024 * 1024;
      if (buffer.length === 0 || buffer.length > maxBytes) {
        res.status(400).json({ error: 'Image must be non-empty and under 8MB.' });
        return;
      }

      const detectedExt = detectImageExtension(buffer);
      if (!detectedExt) {
        res.status(400).json({ error: 'Invalid or corrupted image binary signature.' });
        return;
      }

      const fileName = `img-${Date.now().toString(36)}-${crypto.randomBytes(6).toString('hex')}.${detectedExt}`;
      const targetPath = path.join(uploadsDir, fileName);
      fs.writeFileSync(targetPath, buffer);

      res.json({ url: `/uploads/${fileName}` });
    } catch (err) {
      console.error('Upload error:', err);
      res.status(500).json({ error: 'Failed to process image upload.' });
    }
  });

  app.get('/robots.txt', (_req, res) => {
    const baseUrl = process.env.APP_URL || '';
    const lines = [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /dashboard',
      'Disallow: /auth',
      baseUrl ? `Sitemap: ${baseUrl.replace(/\/$/, '')}/sitemap.xml` : '',
    ]
      .filter(Boolean)
      .join('\n');
    res.type('text/plain').send(lines);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin = (process.env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const staticRoutes = [
      '/',
      '/search',
      '/destinations',
      '/agencies',
      '/safety',
      '/legal',
      '/country/switzerland',
      '/country/switzerland/zurich',
      '/country/united-kingdom',
      '/country/united-kingdom/london',
      '/country/italy',
      '/country/italy/milan',
      '/country/france',
      '/country/france/paris',
      '/country/japan',
      '/country/japan/tokyo',
      '/country/united-arab-emirates',
      '/country/united-arab-emirates/dubai',
    ];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticRoutes
  .map(
    (route) => `  <url>
    <loc>${origin}${route}</loc>
    <changefreq>daily</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;
    res.type('application/xml').send(xml);
  });

  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir, { index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SereneSpace server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
