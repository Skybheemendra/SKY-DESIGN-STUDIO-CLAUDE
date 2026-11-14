import 'dotenv/config';
import cookieParser from 'cookie-parser';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  clearAuthCookie,
  generateRandomToken,
  hashPassword,
  isValidEmail,
  optionalAuth,
  requireAdmin,
  requireAuth,
  sanitizeText,
  setAuthCookie,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import { getDb, getPlanById, getPlanBySlug, queryPlans } from './server/db.ts';
import { seedDatabaseIfEmpty } from './server/seed.ts';
import {
  ensureStorageDirectories,
  FILE_LIMITS,
  processAndStoreImage,
  PUBLIC_THUMBS_DIR,
  resolvePrivateFile,
  ROOT_DIR,
  signDownloadToken,
  storePrivateDocument,
  verifyDownloadToken,
} from './server/storage.ts';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function makeUniqueSlug(base: string, excludePlanId?: number): string {
  const db = getDb();
  const cleanBase = slugify(base) || 'house-plan';
  let candidate = cleanBase;
  let counter = 1;
  while (true) {
    const existing = excludePlanId
      ? db.prepare('SELECT id FROM plans WHERE slug = ? AND id != ?').get(candidate, excludePlanId)
      : db.prepare('SELECT id FROM plans WHERE slug = ?').get(candidate);
    if (!existing) return candidate;
    counter += 1;
    candidate = `${cleanBase}-${counter}`;
  }
}

async function startServer() {
  ensureStorageDirectories();
  await seedDatabaseIfEmpty();

  const app = express();
  const PORT = Number(process.env.PORT || 3000);

  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: false,
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      frameguard: false, // Allow AI Studio preview iframe
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  // Serve ONLY optimized WebP preview thumbnails publicly; storage/private is never exposed
  app.use('/media/thumbs', express.static(PUBLIC_THUMBS_DIR, { maxAge: '7d' }));

  // Rate limiters
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 40,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many authentication attempts. Please wait a few minutes.' },
  });

  const downloadLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 35,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Download rate limit reached. Please wait a few minutes before downloading more files.' },
  });

  const contactLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many inquiries sent. Please try again shortly.' },
  });

  // Multer memory storage for validated multi-file admin uploads
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: FILE_LIMITS.CAD_MAX_BYTES,
      files: 14,
    },
  });

  // ---------------------------------------------------------------------------
  // SEO: robots.txt & dynamic sitemap.xml
  // ---------------------------------------------------------------------------
  app.get('/robots.txt', (req, res) => {
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    res.type('text/plain').send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /account\nDisallow: /api/\nSitemap: ${origin}/sitemap.xml\n`
    );
  });

  app.get('/sitemap.xml', (req, res) => {
    const db = getDb();
    const origin = process.env.APP_URL || `${req.protocol}://${req.get('host')}`;
    const plans = db
      .prepare("SELECT slug, updated_at FROM plans WHERE status = 'published' ORDER BY updated_at DESC")
      .all() as Array<{ slug: string; updated_at: string }>;

    const staticUrls = ['/', '/house-plans', '/services', '/about', '/contact'];
    const urlEntries = [
      ...staticUrls.map(
        (u) => `<url><loc>${origin}${u}</loc><changefreq>weekly</changefreq><priority>${u === '/' ? '1.0' : '0.8'}</priority></url>`
      ),
      ...plans.map(
        (p) =>
          `<url><loc>${origin}/house-plans/${p.slug}</loc><lastmod>${p.updated_at.slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>`
      ),
    ];

    res
      .type('application/xml')
      .send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries.join('\n')}\n</urlset>`);
  });

  // ---------------------------------------------------------------------------
  // Public Config
  // ---------------------------------------------------------------------------
  app.get('/api/config', (_req, res) => {
    const googleClientId = process.env.VITE_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID || '';
    res.json({
      googleEnabled: Boolean(googleClientId),
      googleClientId: googleClientId || null,
    });
  });

  // ---------------------------------------------------------------------------
  // Authentication Endpoints
  // ---------------------------------------------------------------------------
  app.post('/api/auth/register', authLimiter, (req, res) => {
    const name = sanitizeText(String(req.body?.name || ''), 100);
    const email = sanitizeText(String(req.body?.email || ''), 160).toLowerCase();
    const password = String(req.body?.password || '');
    const phone = sanitizeText(String(req.body?.phone || ''), 30) || null;
    const city = sanitizeText(String(req.body?.city || ''), 80) || null;

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Please enter your full name.' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }
    if (password.length < 6) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }

    const db = getDb();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const info = db
      .prepare(
        `INSERT INTO users (name, email, password_hash, role, provider, phone, city, email_verified)
         VALUES (?, ?, ?, 'customer', 'email', ?, ?, 0)`
      )
      .run(name, email, hashPassword(password), phone, city);

    const userId = Number(info.lastInsertRowid);
    const verifyToken = generateRandomToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO email_verifications (user_id, token, expires_at) VALUES (?, ?, ?)').run(
      userId,
      verifyToken,
      expiresAt
    );

    const user = db
      .prepare(
        'SELECT id, name, email, role, phone, city, email_verified, provider, created_at FROM users WHERE id = ?'
      )
      .get(userId) as { id: number; email: string; role: string };

    const token = signAuthToken(user);
    setAuthCookie(res, token);

    res.status(201).json({
      user,
      verificationUrl: `/verify-email?token=${verifyToken}`,
    });
  });

  app.post('/api/auth/login', authLimiter, (req, res) => {
    const email = sanitizeText(String(req.body?.email || ''), 160).toLowerCase();
    const password = String(req.body?.password || '');

    if (!isValidEmail(email) || !password) {
      res.status(400).json({ error: 'Email and password are required.' });
      return;
    }

    const db = getDb();
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | {
          id: number;
          name: string;
          email: string;
          password_hash: string | null;
          role: 'customer' | 'admin';
          phone: string | null;
          city: string | null;
          email_verified: number;
          provider: string;
          created_at: string;
        }
      | undefined;

    if (!row || !row.password_hash || !verifyPassword(password, row.password_hash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(row);
    setAuthCookie(res, token);

    const { password_hash: _pw, ...safeUser } = row;
    res.json({ user: safeUser });
  });

  app.post('/api/auth/google', authLimiter, async (req, res) => {
    const clientId = process.env.VITE_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
    if (!clientId) {
      res.status(501).json({
        error: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID in your environment settings or sign in with email.',
      });
      return;
    }

    const credential = String(req.body?.credential || '');
    if (!credential) {
      res.status(400).json({ error: 'Missing Google credential token.' });
      return;
    }

    try {
      const verifyResp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (!verifyResp.ok) {
        res.status(401).json({ error: 'Invalid Google credential.' });
        return;
      }
      const tokenInfo = (await verifyResp.json()) as {
        aud?: string;
        sub?: string;
        email?: string;
        name?: string;
        email_verified?: string;
      };

      if (tokenInfo.aud !== clientId || !tokenInfo.email || !tokenInfo.sub) {
        res.status(401).json({ error: 'Google token audience mismatch.' });
        return;
      }

      const db = getDb();
      const email = tokenInfo.email.toLowerCase();
      let user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
        | { id: number; email: string; role: string }
        | undefined;

      if (!user) {
        const info = db
          .prepare(
            `INSERT INTO users (name, email, role, provider, google_id, email_verified)
             VALUES (?, ?, 'customer', 'google', ?, 1)`
          )
          .run(sanitizeText(tokenInfo.name || email.split('@')[0], 100), email, tokenInfo.sub);
        user = { id: Number(info.lastInsertRowid), email, role: 'customer' };
      }

      const safeUser = db
        .prepare(
          'SELECT id, name, email, role, phone, city, email_verified, provider, created_at FROM users WHERE id = ?'
        )
        .get(user.id);

      const jwtToken = signAuthToken(user);
      setAuthCookie(res, jwtToken);
      res.json({ user: safeUser });
    } catch {
      res.status(500).json({ error: 'Failed to verify Google Sign-In.' });
    }
  });

  app.post('/api/auth/logout', (_req, res) => {
    clearAuthCookie(res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', optionalAuth, (req: AuthenticatedRequest, res) => {
    if (!req.user) {
      res.json({ user: null, wishlistIds: [] });
      return;
    }
    const db = getDb();
    const wishlistRows = db
      .prepare('SELECT plan_id FROM wishlist WHERE user_id = ?')
      .all(req.user.id) as Array<{ plan_id: number }>;
    res.json({
      user: req.user,
      wishlistIds: wishlistRows.map((r) => r.plan_id),
    });
  });

  app.put('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const name = sanitizeText(String(req.body?.name || ''), 100);
    const phone = sanitizeText(String(req.body?.phone || ''), 30) || null;
    const city = sanitizeText(String(req.body?.city || ''), 80) || null;

    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Name must be at least 2 characters.' });
      return;
    }

    const db = getDb();
    db.prepare("UPDATE users SET name = ?, phone = ?, city = ?, updated_at = datetime('now') WHERE id = ?").run(
      name,
      phone,
      city,
      req.user!.id
    );

    const updated = db
      .prepare(
        'SELECT id, name, email, role, phone, city, email_verified, provider, created_at FROM users WHERE id = ?'
      )
      .get(req.user!.id);

    res.json({ user: updated });
  });

  app.get('/api/auth/verify-email', (req, res) => {
    const token = String(req.query?.token || '');
    if (!token) {
      res.status(400).json({ error: 'Verification token is missing.' });
      return;
    }
    const db = getDb();
    const row = db
      .prepare('SELECT * FROM email_verifications WHERE token = ? AND used = 0')
      .get(token) as { id: number; user_id: number; expires_at: string } | undefined;

    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Verification link is invalid or expired.' });
      return;
    }

    db.prepare('UPDATE users SET email_verified = 1, updated_at = datetime(\'now\') WHERE id = ?').run(row.user_id);
    db.prepare('UPDATE email_verifications SET used = 1 WHERE id = ?').run(row.id);

    res.json({ ok: true, message: 'Your email address has been verified.' });
  });

  app.post('/api/auth/resend-verification', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const verifyToken = generateRandomToken();
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    db.prepare('INSERT INTO email_verifications (user_id, token, expires_at) VALUES (?, ?, ?)').run(
      req.user!.id,
      verifyToken,
      expiresAt
    );
    res.json({
      ok: true,
      verificationUrl: `/verify-email?token=${verifyToken}`,
    });
  });

  app.post('/api/auth/forgot-password', authLimiter, (req, res) => {
    const email = sanitizeText(String(req.body?.email || ''), 160).toLowerCase();
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'Please enter a valid email address.' });
      return;
    }

    const db = getDb();
    const user = db.prepare('SELECT id FROM users WHERE email = ?').get(email) as { id: number } | undefined;

    let resetUrl: string | undefined;
    if (user) {
      const token = generateRandomToken();
      const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
      db.prepare('INSERT INTO password_resets (user_id, token, expires_at) VALUES (?, ?, ?)').run(
        user.id,
        token,
        expiresAt
      );
      resetUrl = `/reset-password?token=${token}`;
    }

    res.json({
      ok: true,
      message: 'If an account matches that email, a password reset link has been generated.',
      // Exposed only when SMTP is not configured so local/evaluation password reset works immediately
      resetUrl: !process.env.SMTP_HOST ? resetUrl : undefined,
    });
  });

  app.post('/api/auth/reset-password', authLimiter, (req, res) => {
    const token = String(req.body?.token || '');
    const password = String(req.body?.password || '');
    if (!token || password.length < 6) {
      res.status(400).json({ error: 'Valid reset token and password (min 6 characters) are required.' });
      return;
    }

    const db = getDb();
    const row = db
      .prepare('SELECT * FROM password_resets WHERE token = ? AND used = 0')
      .get(token) as { id: number; user_id: number; expires_at: string } | undefined;

    if (!row || new Date(row.expires_at).getTime() < Date.now()) {
      res.status(400).json({ error: 'Reset token is invalid or expired.' });
      return;
    }

    db.prepare("UPDATE users SET password_hash = ?, updated_at = datetime('now') WHERE id = ?").run(
      hashPassword(password),
      row.user_id
    );
    db.prepare('UPDATE password_resets SET used = 1 WHERE id = ?').run(row.id);

    res.json({ ok: true, message: 'Password updated successfully. Please sign in.' });
  });

  // ---------------------------------------------------------------------------
  // Public Marketplace Endpoints
  // ---------------------------------------------------------------------------
  app.get('/api/categories', (_req, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT c.*, COUNT(p.id) as plan_count
         FROM categories c
         LEFT JOIN plans p ON p.category_id = c.id AND p.status = 'published'
         GROUP BY c.id
         ORDER BY c.sort_order ASC, c.name ASC`
      )
      .all();
    res.json({ categories: rows });
  });

  app.get('/api/plans', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const category = typeof req.query.category === 'string' ? req.query.category : undefined;
    const plotSize = typeof req.query.plotSize === 'string' ? req.query.plotSize : undefined;
    const facing = typeof req.query.facing === 'string' ? req.query.facing : undefined;
    const bedrooms = req.query.bedrooms ? Number(req.query.bedrooms) : undefined;
    const floors = req.query.floors ? Number(req.query.floors) : undefined;
    const minArea = req.query.minArea ? Number(req.query.minArea) : undefined;
    const maxArea = req.query.maxArea ? Number(req.query.maxArea) : undefined;
    const vastu = req.query.vastu === 'true' ? true : req.query.vastu === 'false' ? false : undefined;
    const featured = req.query.featured === 'true' ? true : undefined;
    const sort = (typeof req.query.sort === 'string' ? req.query.sort : 'newest') as
      | 'newest'
      | 'most_downloaded'
      | 'area_asc'
      | 'area_desc';
    const page = req.query.page ? Number(req.query.page) : 1;
    const limit = req.query.limit ? Number(req.query.limit) : 12;

    const result = queryPlans({
      q,
      category,
      plotSize,
      bedrooms,
      facing,
      floors,
      minArea,
      maxArea,
      vastu,
      featured,
      sort,
      page,
      limit,
    });

    res.json(result);
  });

  app.get('/api/plans/:slug', optionalAuth, (req: AuthenticatedRequest, res) => {
    const includeDrafts = req.user?.role === 'admin';
    const plan = getPlanBySlug(String(req.params.slug), includeDrafts);
    if (!plan) {
      res.status(404).json({ error: 'House plan not found.' });
      return;
    }

    const db = getDb();
    const related = queryPlans({
      category: plan.category_slug,
      limit: 5,
    }).items.filter((p) => p.id !== plan.id).slice(0, 4);

    let isWishlisted = false;
    if (req.user) {
      const w = db
        .prepare('SELECT id FROM wishlist WHERE user_id = ? AND plan_id = ?')
        .get(req.user.id, plan.id);
      isWishlisted = Boolean(w);
    }

    res.json({ plan, related, isWishlisted });
  });

  app.post('/api/contact', contactLimiter, (req, res) => {
    const name = sanitizeText(String(req.body?.name || ''), 100);
    const email = sanitizeText(String(req.body?.email || ''), 160).toLowerCase();
    const phone = sanitizeText(String(req.body?.phone || ''), 30) || null;
    const inquiryType = req.body?.inquiryType === 'custom_plan' ? 'custom_plan' : 'contact';
    const plotSize = sanitizeText(String(req.body?.plotSize || ''), 60) || null;
    const city = sanitizeText(String(req.body?.city || ''), 80) || null;
    const message = sanitizeText(String(req.body?.message || ''), 2000);

    if (!name || !isValidEmail(email) || !message || message.length < 10) {
      res.status(400).json({ error: 'Please provide your name, valid email, and project details.' });
      return;
    }

    const db = getDb();
    db.prepare(
      `INSERT INTO inquiries (name, email, phone, inquiry_type, plot_size, city, message)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(name, email, phone, inquiryType, plotSize, city, message);

    res.status(201).json({
      ok: true,
      message: 'Your inquiry has been received by Sky Design Studio. Our architects will respond within 24 hours.',
    });
  });

  // ---------------------------------------------------------------------------
  // Customer Protected Routes (Wishlist & Signed Downloads)
  // ---------------------------------------------------------------------------
  app.get('/api/wishlist', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT p.*, c.name as category_name, c.slug as category_slug,
          (SELECT thumb_url FROM plan_images WHERE plan_id = p.id ORDER BY is_cover DESC, sort_order ASC, id ASC LIMIT 1) as cover_thumb,
          (SELECT webp_url FROM plan_images WHERE plan_id = p.id ORDER BY is_cover DESC, sort_order ASC, id ASC LIMIT 1) as cover_webp
         FROM wishlist w
         JOIN plans p ON w.plan_id = p.id
         JOIN categories c ON p.category_id = c.id
         WHERE w.user_id = ? AND p.status = 'published'
         ORDER BY w.created_at DESC`
      )
      .all(req.user!.id);
    res.json({ items: rows });
  });

  app.post('/api/wishlist/toggle', requireAuth, (req: AuthenticatedRequest, res) => {
    const planId = Number(req.body?.planId);
    if (!planId || Number.isNaN(planId)) {
      res.status(400).json({ error: 'Invalid plan ID.' });
      return;
    }
    const db = getDb();
    const existing = db
      .prepare('SELECT id FROM wishlist WHERE user_id = ? AND plan_id = ?')
      .get(req.user!.id, planId);

    if (existing) {
      db.prepare('DELETE FROM wishlist WHERE user_id = ? AND plan_id = ?').run(req.user!.id, planId);
      res.json({ saved: false });
    } else {
      db.prepare('INSERT OR IGNORE INTO wishlist (user_id, plan_id) VALUES (?, ?)').run(req.user!.id, planId);
      res.json({ saved: true });
    }
  });

  /**
   * Step 1 of Secure Download:
   * Verifies authenticated user + plan availability and issues a short-lived (90s) HMAC-signed URL.
   */
  app.post('/api/downloads/request', requireAuth, downloadLimiter, (req: AuthenticatedRequest, res) => {
    const planId = Number(req.body?.planId);
    const fileType = req.body?.fileType as 'image' | 'pdf' | 'cad';

    if (!planId || !['image', 'pdf', 'cad'].includes(fileType)) {
      res.status(400).json({ error: 'Invalid download request.' });
      return;
    }

    const db = getDb();
    const plan = db.prepare("SELECT id, slug, status FROM plans WHERE id = ? AND status = 'published'").get(planId) as
      | { id: number; slug: string; status: string }
      | undefined;

    if (!plan) {
      res.status(404).json({ error: 'House plan not found.' });
      return;
    }

    const fileRow = db
      .prepare('SELECT * FROM plan_files WHERE plan_id = ? AND file_type = ?')
      .get(planId, fileType) as { private_path: string; original_name: string } | undefined;

    if (!fileRow || !resolvePrivateFile(fileRow.private_path)) {
      res.status(404).json({ error: `No ${fileType.toUpperCase()} file is available for this plan.` });
      return;
    }

    const token = signDownloadToken({
      userId: req.user!.id,
      planId,
      fileType,
    });

    res.json({
      signedUrl: `/api/downloads/file?token=${encodeURIComponent(token)}`,
      expiresInSeconds: 90,
    });
  });

  /**
   * Step 2 of Secure Download:
   * Validates HMAC token, session user match, logs download in DB, and streams private file.
   */
  app.get('/api/downloads/file', requireAuth, downloadLimiter, (req: AuthenticatedRequest, res) => {
    const token = String(req.query?.token || '');
    const payload = verifyDownloadToken(token);
    if (!payload) {
      res.status(403).json({ error: 'Download link has expired or is invalid. Please request a fresh download.' });
      return;
    }

    if (payload.userId !== req.user!.id) {
      res.status(403).json({ error: 'This signed download URL belongs to a different user session.' });
      return;
    }

    const db = getDb();
    const fileRow = db
      .prepare('SELECT * FROM plan_files WHERE plan_id = ? AND file_type = ?')
      .get(payload.planId, payload.fileType) as
      | { private_path: string; original_name: string; mime_type: string }
      | undefined;

    if (!fileRow) {
      res.status(404).json({ error: 'Requested file not found.' });
      return;
    }

    const resolvedPath = resolvePrivateFile(fileRow.private_path);
    if (!resolvedPath) {
      res.status(404).json({ error: 'Stored file could not be located.' });
      return;
    }

    // Record download audit entry and increment plan counter
    db.prepare(
      'INSERT INTO downloads (user_id, plan_id, file_type, ip_address, user_agent) VALUES (?, ?, ?, ?, ?)'
    ).run(
      req.user!.id,
      payload.planId,
      payload.fileType,
      req.ip || 'unknown',
      String(req.headers['user-agent'] || '').slice(0, 255)
    );

    db.prepare('UPDATE plans SET download_count = download_count + 1 WHERE id = ?').run(payload.planId);

    res.setHeader('Cache-Control', 'no-store');
    res.download(resolvedPath, fileRow.original_name);
  });

  app.get('/api/downloads/history', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const rows = db
      .prepare(
        `SELECT d.id, d.file_type, d.downloaded_at, p.id as plan_id, p.title as plan_title, p.slug as plan_slug,
          p.plot_size, c.name as category_name,
          (SELECT thumb_url FROM plan_images WHERE plan_id = p.id ORDER BY is_cover DESC, sort_order ASC, id ASC LIMIT 1) as cover_thumb
         FROM downloads d
         JOIN plans p ON d.plan_id = p.id
         JOIN categories c ON p.category_id = c.id
         WHERE d.user_id = ?
         ORDER BY d.downloaded_at DESC
         LIMIT 100`
      )
      .all(req.user!.id);
    res.json({ history: rows });
  });

  // ---------------------------------------------------------------------------
  // Admin Protected Routes
  // ---------------------------------------------------------------------------
  app.get('/api/admin/stats', requireAdmin, (_req, res) => {
    const db = getDb();
    const totals = {
      totalPlans: (db.prepare('SELECT COUNT(*) as c FROM plans').get() as { c: number }).c,
      publishedPlans: (db.prepare("SELECT COUNT(*) as c FROM plans WHERE status = 'published'").get() as { c: number }).c,
      draftPlans: (db.prepare("SELECT COUNT(*) as c FROM plans WHERE status = 'draft'").get() as { c: number }).c,
      totalUsers: (db.prepare('SELECT COUNT(*) as c FROM users').get() as { c: number }).c,
      totalDownloads: (db.prepare('SELECT COALESCE(SUM(download_count), 0) as c FROM plans').get() as { c: number }).c,
      recordedEvents: (db.prepare('SELECT COUNT(*) as c FROM downloads').get() as { c: number }).c,
      newInquiries: (db.prepare("SELECT COUNT(*) as c FROM inquiries WHERE status = 'new'").get() as { c: number }).c,
    };

    const topPlans = db
      .prepare(
        `SELECT p.id, p.title, p.slug, p.plot_size, p.download_count, c.name as category_name
         FROM plans p JOIN categories c ON p.category_id = c.id
         ORDER BY p.download_count DESC LIMIT 6`
      )
      .all();

    const recentDownloads = db
      .prepare(
        `SELECT d.id, d.file_type, d.downloaded_at, u.name as user_name, u.email as user_email,
          p.title as plan_title, p.slug as plan_slug
         FROM downloads d
         JOIN users u ON d.user_id = u.id
         JOIN plans p ON d.plan_id = p.id
         ORDER BY d.downloaded_at DESC LIMIT 25`
      )
      .all();

    const byCategory = db
      .prepare(
        `SELECT c.name, COUNT(p.id) as plan_count, COALESCE(SUM(p.download_count), 0) as total_downloads
         FROM categories c LEFT JOIN plans p ON p.category_id = c.id
         GROUP BY c.id ORDER BY c.sort_order ASC`
      )
      .all();

    res.json({ totals, topPlans, recentDownloads, byCategory });
  });

  app.get('/api/admin/plans', requireAdmin, (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const result = queryPlans({ q, includeDrafts: true, limit: 100 });
    res.json(result);
  });

  const planUploadFields = upload.fields([
    { name: 'images', maxCount: 10 },
    { name: 'pdf', maxCount: 1 },
    { name: 'cad', maxCount: 1 },
  ]);

  app.post('/api/admin/plans', requireAdmin, planUploadFields, async (req, res) => {
    try {
      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const imageFiles = files?.images || [];
      const pdfFile = files?.pdf?.[0];
      const cadFile = files?.cad?.[0];

      const title = sanitizeText(String(req.body?.title || ''), 160);
      const rawSlug = sanitizeText(String(req.body?.slug || ''), 100);
      const description = sanitizeText(String(req.body?.description || ''), 5000);
      const categoryId = Number(req.body?.category_id);
      const plotSize = sanitizeText(String(req.body?.plot_size || ''), 40);
      const plotArea = Number(req.body?.plot_area_sqft);
      const builtUpArea = Number(req.body?.built_up_area_sqft);
      const floors = Number(req.body?.floors || 1);
      const bedrooms = Number(req.body?.bedrooms ?? 3);
      const bathrooms = Number(req.body?.bathrooms ?? 2);
      const facing = sanitizeText(String(req.body?.facing || 'East'), 30);
      const vastu = req.body?.vastu_compliant === 'true' || req.body?.vastu_compliant === '1' ? 1 : 0;
      const estimatedCost = sanitizeText(String(req.body?.estimated_cost || ''), 60) || null;
      const priceInr = Math.max(0, Number(req.body?.price_inr || 0));
      const status = req.body?.status === 'draft' ? 'draft' : 'published';
      const featured = req.body?.featured === 'true' || req.body?.featured === '1' ? 1 : 0;

      if (!title || !description || !categoryId || !plotSize || !plotArea || !builtUpArea) {
        res.status(400).json({ error: 'Please complete all required plan specification fields.' });
        return;
      }

      if (imageFiles.length === 0) {
        res.status(400).json({ error: 'Please upload at least one architectural plan image.' });
        return;
      }

      // Validate file types & size limits
      for (const img of imageFiles) {
        if (!['image/jpeg', 'image/png', 'image/webp'].includes(img.mimetype)) {
          res.status(400).json({ error: `Invalid image type (${img.originalname}). Allowed: JPG, PNG, WebP.` });
          return;
        }
        if (img.size > FILE_LIMITS.IMAGE_MAX_BYTES) {
          res.status(400).json({ error: `Image ${img.originalname} exceeds the 10MB limit.` });
          return;
        }
      }

      if (pdfFile) {
        const ext = path.extname(pdfFile.originalname).toLowerCase();
        if (ext !== '.pdf' && pdfFile.mimetype !== 'application/pdf') {
          res.status(400).json({ error: 'Blueprint PDF must be a valid .pdf file.' });
          return;
        }
        if (pdfFile.size > FILE_LIMITS.PDF_MAX_BYTES) {
          res.status(400).json({ error: 'PDF file exceeds the 25MB limit.' });
          return;
        }
      }

      if (cadFile) {
        const ext = path.extname(cadFile.originalname).toLowerCase();
        if (!['.dwg', '.dxf'].includes(ext)) {
          res.status(400).json({ error: 'CAD file must be a .dwg or .dxf drawing.' });
          return;
        }
        if (cadFile.size > FILE_LIMITS.CAD_MAX_BYTES) {
          res.status(400).json({ error: 'CAD file exceeds the 50MB limit.' });
          return;
        }
      }

      const db = getDb();
      const slug = makeUniqueSlug(rawSlug || title);

      const planResult = db
        .prepare(
          `INSERT INTO plans (
            title, slug, description, category_id, plot_size, plot_area_sqft,
            built_up_area_sqft, floors, bedrooms, bathrooms, facing, vastu_compliant,
            estimated_cost, price_inr, status, featured
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
        .run(
          title,
          slug,
          description,
          categoryId,
          plotSize,
          plotArea,
          builtUpArea,
          floors,
          bedrooms,
          bathrooms,
          facing,
          vastu,
          estimatedCost,
          priceInr,
          status,
          featured
        );

      const planId = Number(planResult.lastInsertRowid);

      for (let i = 0; i < imageFiles.length; i++) {
        const img = imageFiles[i];
        const processed = await processAndStoreImage(img.buffer, slug, i);
        db.prepare(
          `INSERT INTO plan_images (plan_id, private_path, thumb_url, webp_url, alt_text, sort_order, is_cover, file_size_bytes)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(
          planId,
          processed.privatePath,
          processed.thumbUrl,
          processed.webpUrl,
          `${title} view ${i + 1}`,
          i,
          i === 0 ? 1 : 0,
          processed.sizeBytes
        );

        if (i === 0) {
          db.prepare(
            `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
             VALUES (?, 'image', ?, ?, 'image/jpeg', ?)`
          ).run(planId, `${slug}-elevation.jpg`, processed.privatePath, processed.sizeBytes);
        }
      }

      if (pdfFile) {
        const storedPdf = storePrivateDocument(pdfFile.buffer, 'pdf', slug, pdfFile.originalname);
        db.prepare(
          `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
           VALUES (?, 'pdf', ?, ?, 'application/pdf', ?)`
        ).run(planId, pdfFile.originalname, storedPdf.privatePath, storedPdf.sizeBytes);
      }

      if (cadFile) {
        const storedCad = storePrivateDocument(cadFile.buffer, 'cad', slug, cadFile.originalname);
        db.prepare(
          `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
           VALUES (?, 'cad', ?, ?, 'application/acad', ?)`
        ).run(planId, cadFile.originalname, storedCad.privatePath, storedCad.sizeBytes);
      }

      const created = getPlanById(planId);
      res.status(201).json({ plan: created });
    } catch (err) {
      console.error('Admin create plan error:', err);
      res.status(500).json({ error: 'Failed to save house plan.' });
    }
  });

  app.put('/api/admin/plans/:id', requireAdmin, planUploadFields, async (req, res) => {
    try {
      const planId = Number(req.params.id);
      const db = getDb();
      const existing = getPlanById(planId);
      if (!existing) {
        res.status(404).json({ error: 'Plan not found.' });
        return;
      }

      const files = req.files as Record<string, Express.Multer.File[]> | undefined;
      const newImages = files?.images || [];
      const pdfFile = files?.pdf?.[0];
      const cadFile = files?.cad?.[0];

      const title = sanitizeText(String(req.body?.title || existing.title), 160);
      const rawSlug = sanitizeText(String(req.body?.slug || existing.slug), 100);
      const slug = makeUniqueSlug(rawSlug || title, planId);
      const description = sanitizeText(String(req.body?.description || existing.description), 5000);
      const categoryId = Number(req.body?.category_id || existing.category_id);
      const plotSize = sanitizeText(String(req.body?.plot_size || existing.plot_size), 40);
      const plotArea = Number(req.body?.plot_area_sqft || existing.plot_area_sqft);
      const builtUpArea = Number(req.body?.built_up_area_sqft || existing.built_up_area_sqft);
      const floors = Number(req.body?.floors ?? existing.floors);
      const bedrooms = Number(req.body?.bedrooms ?? existing.bedrooms);
      const bathrooms = Number(req.body?.bathrooms ?? existing.bathrooms);
      const facing = sanitizeText(String(req.body?.facing || existing.facing), 30);
      const vastu =
        req.body?.vastu_compliant !== undefined
          ? req.body.vastu_compliant === 'true' || req.body.vastu_compliant === '1'
            ? 1
            : 0
          : existing.vastu_compliant;
      const estimatedCost =
        req.body?.estimated_cost !== undefined
          ? sanitizeText(String(req.body.estimated_cost), 60) || null
          : existing.estimated_cost;
      const priceInr =
        req.body?.price_inr !== undefined ? Math.max(0, Number(req.body.price_inr)) : existing.price_inr;
      const status = req.body?.status === 'draft' ? 'draft' : 'published';
      const featured =
        req.body?.featured !== undefined
          ? req.body.featured === 'true' || req.body.featured === '1'
            ? 1
            : 0
          : existing.featured;

      db.prepare(
        `UPDATE plans SET
          title = ?, slug = ?, description = ?, category_id = ?, plot_size = ?,
          plot_area_sqft = ?, built_up_area_sqft = ?, floors = ?, bedrooms = ?,
          bathrooms = ?, facing = ?, vastu_compliant = ?, estimated_cost = ?,
          price_inr = ?, status = ?, featured = ?, updated_at = datetime('now')
         WHERE id = ?`
      ).run(
        title,
        slug,
        description,
        categoryId,
        plotSize,
        plotArea,
        builtUpArea,
        floors,
        bedrooms,
        bathrooms,
        facing,
        vastu,
        estimatedCost,
        priceInr,
        status,
        featured,
        planId
      );

      // Handle deleted or reordered existing images
      if (req.body?.keepImageIds) {
        try {
          const keepIds = JSON.parse(String(req.body.keepImageIds)) as number[];
          if (Array.isArray(keepIds)) {
            const currentImgs = db
              .prepare('SELECT id FROM plan_images WHERE plan_id = ?')
              .all(planId) as Array<{ id: number }>;
            for (const row of currentImgs) {
              if (!keepIds.includes(row.id)) {
                db.prepare('DELETE FROM plan_images WHERE id = ?').run(row.id);
              }
            }
            keepIds.forEach((imgId, idx) => {
              db.prepare('UPDATE plan_images SET sort_order = ?, is_cover = ? WHERE id = ? AND plan_id = ?').run(
                idx,
                idx === 0 ? 1 : 0,
                imgId,
                planId
              );
            });
          }
        } catch {
          // ignore malformed keepImageIds
        }
      }

      if (newImages.length > 0) {
        const currentCount = (
          db.prepare('SELECT COUNT(*) as c FROM plan_images WHERE plan_id = ?').get(planId) as { c: number }
        ).c;
        for (let i = 0; i < newImages.length; i++) {
          const img = newImages[i];
          if (!['image/jpeg', 'image/png', 'image/webp'].includes(img.mimetype)) {
            res.status(400).json({ error: `Invalid image type (${img.originalname}).` });
            return;
          }
          if (img.size > FILE_LIMITS.IMAGE_MAX_BYTES) {
            res.status(400).json({ error: `Image ${img.originalname} exceeds 10MB.` });
            return;
          }
          const processed = await processAndStoreImage(img.buffer, slug, currentCount + i);
          const isCover = currentCount === 0 && i === 0 ? 1 : 0;
          db.prepare(
            `INSERT INTO plan_images (plan_id, private_path, thumb_url, webp_url, alt_text, sort_order, is_cover, file_size_bytes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
          ).run(
            planId,
            processed.privatePath,
            processed.thumbUrl,
            processed.webpUrl,
            `${title} view ${currentCount + i + 1}`,
            currentCount + i,
            isCover,
            processed.sizeBytes
          );
        }
      }

      // Sync cover image as downloadable 'image' file
      const coverImg = db
        .prepare(
          'SELECT private_path, file_size_bytes FROM plan_images WHERE plan_id = ? ORDER BY is_cover DESC, sort_order ASC, id ASC LIMIT 1'
        )
        .get(planId) as { private_path: string; file_size_bytes: number } | undefined;
      if (coverImg) {
        db.prepare(
          `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
           VALUES (?, 'image', ?, ?, 'image/jpeg', ?)
           ON CONFLICT(plan_id, file_type) DO UPDATE SET
             original_name = excluded.original_name,
             private_path = excluded.private_path,
             file_size_bytes = excluded.file_size_bytes`
        ).run(planId, `${slug}-elevation.jpg`, coverImg.private_path, coverImg.file_size_bytes);
      }

      if (pdfFile) {
        const ext = path.extname(pdfFile.originalname).toLowerCase();
        if (ext !== '.pdf' || pdfFile.size > FILE_LIMITS.PDF_MAX_BYTES) {
          res.status(400).json({ error: 'PDF must be .pdf and under 25MB.' });
          return;
        }
        const storedPdf = storePrivateDocument(pdfFile.buffer, 'pdf', slug, pdfFile.originalname);
        db.prepare(
          `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
           VALUES (?, 'pdf', ?, ?, 'application/pdf', ?)
           ON CONFLICT(plan_id, file_type) DO UPDATE SET
             original_name = excluded.original_name,
             private_path = excluded.private_path,
             file_size_bytes = excluded.file_size_bytes`
        ).run(planId, pdfFile.originalname, storedPdf.privatePath, storedPdf.sizeBytes);
      }

      if (cadFile) {
        const ext = path.extname(cadFile.originalname).toLowerCase();
        if (!['.dwg', '.dxf'].includes(ext) || cadFile.size > FILE_LIMITS.CAD_MAX_BYTES) {
          res.status(400).json({ error: 'CAD must be .dwg or .dxf and under 50MB.' });
          return;
        }
        const storedCad = storePrivateDocument(cadFile.buffer, 'cad', slug, cadFile.originalname);
        db.prepare(
          `INSERT INTO plan_files (plan_id, file_type, original_name, private_path, mime_type, file_size_bytes)
           VALUES (?, 'cad', ?, ?, 'application/acad', ?)
           ON CONFLICT(plan_id, file_type) DO UPDATE SET
             original_name = excluded.original_name,
             private_path = excluded.private_path,
             file_size_bytes = excluded.file_size_bytes`
        ).run(planId, cadFile.originalname, storedCad.privatePath, storedCad.sizeBytes);
      }

      res.json({ plan: getPlanById(planId) });
    } catch (err) {
      console.error('Admin update plan error:', err);
      res.status(500).json({ error: 'Failed to update plan.' });
    }
  });

  app.delete('/api/admin/plans/:id', requireAdmin, (req, res) => {
    const planId = Number(req.params.id);
    const db = getDb();
    const result = db.prepare('DELETE FROM plans WHERE id = ?').run(planId);
    if (result.changes === 0) {
      res.status(404).json({ error: 'Plan not found.' });
      return;
    }
    res.json({ ok: true });
  });

  app.post('/api/admin/categories', requireAdmin, (req, res) => {
    const name = sanitizeText(String(req.body?.name || ''), 60);
    const description = sanitizeText(String(req.body?.description || ''), 300) || null;
    if (!name || name.length < 2) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const slug = slugify(name);
    const db = getDb();
    try {
      const info = db
        .prepare('INSERT INTO categories (name, slug, description, sort_order) VALUES (?, ?, ?, 10)')
        .run(name, slug, description);
      const cat = db.prepare('SELECT * FROM categories WHERE id = ?').get(info.lastInsertRowid);
      res.status(201).json({ category: cat });
    } catch {
      res.status(409).json({ error: 'Category already exists.' });
    }
  });

  app.delete('/api/admin/categories/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const db = getDb();
    const linked = (db.prepare('SELECT COUNT(*) as c FROM plans WHERE category_id = ?').get(id) as { c: number }).c;
    if (linked > 0) {
      res.status(400).json({ error: `Cannot delete category while ${linked} plan(s) reference it.` });
      return;
    }
    db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    res.json({ ok: true });
  });

  app.get('/api/admin/users', requireAdmin, (_req, res) => {
    const db = getDb();
    const users = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role, u.phone, u.city, u.email_verified, u.provider, u.created_at,
          (SELECT COUNT(*) FROM downloads d WHERE d.user_id = u.id) as download_count
         FROM users u ORDER BY u.created_at DESC`
      )
      .all();
    res.json({ users });
  });

  app.patch('/api/admin/users/:id/role', requireAdmin, (req: AuthenticatedRequest, res) => {
    const targetId = Number(req.params.id);
    const role = req.body?.role === 'admin' ? 'admin' : 'customer';
    if (targetId === req.user!.id && role !== 'admin') {
      res.status(400).json({ error: 'You cannot remove your own admin role.' });
      return;
    }
    const db = getDb();
    db.prepare("UPDATE users SET role = ?, updated_at = datetime('now') WHERE id = ?").run(role, targetId);
    res.json({ ok: true });
  });

  app.get('/api/admin/inquiries', requireAdmin, (_req, res) => {
    const db = getDb();
    const rows = db.prepare('SELECT * FROM inquiries ORDER BY created_at DESC LIMIT 100').all();
    res.json({ inquiries: rows });
  });

  app.patch('/api/admin/inquiries/:id', requireAdmin, (req, res) => {
    const id = Number(req.params.id);
    const status = ['new', 'reviewed', 'archived'].includes(req.body?.status) ? req.body.status : 'reviewed';
    const db = getDb();
    db.prepare('UPDATE inquiries SET status = ? WHERE id = ?').run(status, id);
    res.json({ ok: true });
  });

  // Explicitly block any direct access to private storage or database files
  app.use(['/storage/private', '/data'], (_req, res) => {
    res.status(403).json({ error: 'Direct access to private storage is forbidden.' });
  });

  // ---------------------------------------------------------------------------
  // Frontend Serving (Vite Dev Middleware or Production Static Dist)
  // ---------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Sky Design Studio running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
