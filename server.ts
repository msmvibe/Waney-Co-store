import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const PORT = Number(process.env.PORT) || 3000;
const COOKIE_NAME = 'waney_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const SESSION_SECRET = crypto.randomBytes(32);
const revokedJtis = new Set<string>();
const SUPER_ADMIN_TELEGRAM_ID = '8764505239';

function getSupabaseClient(): SupabaseClient | null {
  const url = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const key = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_ANON_KEY ||
    ''
  ).trim();
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

function resolveCallerTelegramId(req: Request): string {
  const headerId = (req.get('x-telegram-id') || '').trim();
  if (/^\d{4,20}$/.test(headerId)) {
    return headerId;
  }
  return '';
}

async function sendTelegramAdminNotification(developer: {
  fullName: string;
  studioName: string;
  telegramUsername: string;
  telegramId: string;
  phoneNumber: string;
  bio: string;
}): Promise<{ sent: boolean; reason?: string }> {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) {
    return { sent: false, reason: 'TELEGRAM_BOT_TOKEN_NOT_SET' };
  }

  const text = [
    '🆕 Yangi Developer Arizasi (Waney & Co Store)',
    '',
    `👤 Ism: ${developer.fullName}`,
    `🏢 Studiya / Brend: ${developer.studioName}`,
    `✈️ Telegram: ${developer.telegramUsername}`,
    `🆔 Telegram ID: ${developer.telegramId}`,
    `📞 Telefon: ${developer.phoneNumber}`,
    `📝 Bio: ${developer.bio || 'Kiritilmagan'}`,
    '',
    'Holat: pending (Profil -> Admin Moderatsiya bo‘limida tasdiqlang)',
  ].join('\n');

  try {
    const response = await fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: SUPER_ADMIN_TELEGRAM_ID,
          text,
          disable_web_page_preview: true,
        }),
      }
    );
    if (!response.ok) {
      return { sent: false, reason: `HTTP_${response.status}` };
    }
    return { sent: true };
  } catch {
    return { sent: false, reason: 'NETWORK_ERROR' };
  }
}

function mapDeveloperRow(row: Record<string, unknown>) {
  return {
    id: String(row.id ?? ''),
    telegramId: String(row.telegram_id ?? ''),
    fullName: String(row.full_name ?? ''),
    studioName: String(row.studio_name ?? ''),
    telegramUsername: String(row.telegram_username ?? ''),
    phoneNumber: String(row.phone_number ?? ''),
    bio: String(row.bio ?? ''),
    status:
      row.status === 'approved' || row.status === 'rejected'
        ? row.status
        : 'pending',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function sanitizeMediaUrl(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  if (/^https?:\/\//i.test(val)) return val;
  if (/^data:image\/(png|jpeg|jpg|webp|gif);base64,[a-zA-Z0-9+/=]+$/i.test(val)) {
    return val;
  }
  return '';
}

function sanitizeScreenshotsList(rawList: unknown, fallbackSingle?: unknown): string[] {
  const arr = Array.isArray(rawList)
    ? rawList.map((item) => sanitizeMediaUrl(item)).filter(Boolean)
    : [];
  const unique = Array.from(new Set(arr)).slice(0, 3);
  if (unique.length > 0) return unique;
  const fallback = sanitizeMediaUrl(fallbackSingle);
  return fallback ? [fallback] : [];
}

function mapProductRow(row: Record<string, unknown>) {
  const legacySingle = row.screenshot_url || row.preview_url;
  const screenshots = sanitizeScreenshotsList(row.screenshots, legacySingle);
  const videoUrl = sanitizeMediaUrl(row.video_url) || undefined;
  const previewUrl =
    sanitizeMediaUrl(row.preview_url) ||
    screenshots[0] ||
    sanitizeMediaUrl(row.screenshot_url) ||
    undefined;

  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    tagline: String(row.tagline ?? ''),
    description: String(row.description ?? ''),
    category: String(row.category ?? 'Mobile Apps'),
    platform: String(row.platform ?? ''),
    version: String(row.version ?? 'v1.0.0'),
    iconUrl: sanitizeMediaUrl(row.icon_url) || String(row.icon_url ?? ''),
    previewUrl,
    screenshotUrl: sanitizeMediaUrl(row.screenshot_url) || undefined,
    screenshots,
    videoUrl,
    actionUrl: String(row.action_url ?? ''),
    features: Array.isArray(row.features) ? row.features.map(String) : [],
    requirements: String(row.requirements ?? ''),
    isFeatured: Boolean(row.is_featured),
    downloadsCount:
      typeof row.downloads_count === 'number' ? row.downloads_count : 0,
    source: row.source === 'official' ? 'official' : 'community',
    authorName: String(row.author_name ?? 'Waney & Co'),
    authorTelegram: row.author_telegram
      ? String(row.author_telegram)
      : undefined,
    developerTelegramId: row.developer_telegram_id
      ? String(row.developer_telegram_id)
      : undefined,
    status:
      row.status === 'pending' || row.status === 'rejected'
        ? row.status
        : 'approved',
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? new Date().toISOString()),
  };
}

interface SessionPayload {
  jti: string;
  role: 'admin';
  exp: number;
}

interface FailedAttemptState {
  count: number;
  resetAt: number;
}

const failedAttemptsByIp = new Map<string, FailedAttemptState>();
const MAX_FAILED_ATTEMPTS = 10;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;

function getConfiguredAdminPassword(): string {
  return process.env.ADMIN_PASSWORD ?? '';
}

function timingSafePasswordMatch(submitted: string, configured: string): boolean {
  const submittedHash = crypto.createHash('sha256').update(submitted).digest();
  const configuredHash = crypto.createHash('sha256').update(configured).digest();
  return crypto.timingSafeEqual(submittedHash, configuredHash);
}

function signSessionToken(): string {
  const payload: SessionPayload = {
    jti: crypto.randomBytes(16).toString('hex'),
    role: 'admin',
    exp: Date.now() + SESSION_TTL_SECONDS * 1000,
  };
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url'
  );
  const signature = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${signature}`;
}

function verifySessionToken(token: string): SessionPayload | null {
  if (!token || !token.includes('.')) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encodedPayload, providedSig] = parts;
  if (!encodedPayload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encodedPayload)
    .digest('base64url');

  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (providedBuf.length !== expectedBuf.length) return null;
  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8')
    ) as SessionPayload;
    if (
      parsed.role !== 'admin' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now() ||
      typeof parsed.jti !== 'string' ||
      revokedJtis.has(parsed.jti)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const val = part.slice(eqIndex + 1).trim();
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = val;
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = req.get('x-forwarded-proto')?.split(',')[0]?.trim();
  return req.secure || forwardedProto === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'Path=/',
    `Max-Age=${SESSION_TTL_SECONDS}`,
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function clearSessionCookie(req: Request, res: Response): void {
  const https = isHttpsRequest(req);
  const parts = [
    `${COOKIE_NAME}=`,
    'HttpOnly',
    'Path=/',
    'Max-Age=0',
    https ? 'SameSite=None' : 'SameSite=Lax',
  ];
  if (https) {
    parts.push('Secure', 'Partitioned');
  }
  res.setHeader('Set-Cookie', parts.join('; '));
}

function verifySameOrigin(req: Request): boolean {
  const origin = req.get('origin');
  if (!origin) return true;
  const host = (req.get('x-forwarded-host') || req.get('host') || '')
    .split(',')[0]
    .trim();
  if (!host) return false;
  try {
    const originHost = new URL(origin).host;
    return originHost === host;
  } catch {
    return false;
  }
}

function extractSessionToken(req: Request): string {
  const cookies = parseCookies(req.headers.cookie);
  if (cookies[COOKIE_NAME]) {
    return cookies[COOKIE_NAME];
  }
  const authHeader = req.get('authorization');
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return '';
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '5mb' }));

  app.get('/api/admin-auth', (req: Request, res: Response) => {
    const configured = getConfiguredAdminPassword().length > 0;
    const token = extractSessionToken(req);
    const session = configured ? verifySessionToken(token) : null;
    res.json({
      authenticated: Boolean(session),
      configured,
    });
  });

  app.post('/api/admin-auth', (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({
        authenticated: false,
        error: 'Noto‘g‘ri manba (Origin) so‘rovi.',
      });
      return;
    }

    const configuredPassword = getConfiguredAdminPassword();
    if (!configuredPassword) {
      res.status(503).json({
        authenticated: false,
        configured: false,
        error:
          'ADMIN_PASSWORD server muhit o‘zgaruvchisi (Secrets) hali sozlanmagan.',
      });
      return;
    }

    const clientIp = req.ip || 'unknown';
    const now = Date.now();
    const attempt = failedAttemptsByIp.get(clientIp);
    if (attempt && attempt.resetAt > now && attempt.count >= MAX_FAILED_ATTEMPTS) {
      res.status(429).json({
        authenticated: false,
        configured: true,
        error: 'Juda ko‘p noto‘g‘ri urinish. Bir necha daqiqadan so‘ng urinib ko‘ring.',
      });
      return;
    }

    const body = req.body as { password?: unknown } | undefined;
    const submittedPassword =
      body && typeof body.password === 'string' ? body.password : '';

    if (!submittedPassword) {
      res.status(400).json({
        authenticated: false,
        configured: true,
        error: 'Parolni kiriting.',
      });
      return;
    }

    if (!timingSafePasswordMatch(submittedPassword, configuredPassword)) {
      const nextCount =
        attempt && attempt.resetAt > now ? attempt.count + 1 : 1;
      failedAttemptsByIp.set(clientIp, {
        count: nextCount,
        resetAt:
          attempt && attempt.resetAt > now
            ? attempt.resetAt
            : now + RATE_LIMIT_WINDOW_MS,
      });

      res.status(401).json({
        authenticated: false,
        configured: true,
        error: 'Kirish paroli noto‘g‘ri. Qaytadan urinib ko‘ring.',
      });
      return;
    }

    failedAttemptsByIp.delete(clientIp);
    const token = signSessionToken();
    setSessionCookie(req, res, token);

    res.json({
      authenticated: true,
      configured: true,
      token,
    });
  });

  const uniqueVisitors = new Set<string>();
  const productDownloadCounts: Record<string, number> = {};
  let serverTotalDownloads = 0;

  app.get('/api/analytics', (_req: Request, res: Response) => {
    res.json({
      totalUsers: uniqueVisitors.size,
      totalDownloads: serverTotalDownloads,
      productDownloads: productDownloadCounts,
    });
  });

  app.post('/api/analytics/visit', (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }
    const body = req.body as { visitorId?: unknown } | undefined;
    const visitorId =
      body && typeof body.visitorId === 'string' ? body.visitorId.trim() : '';
    if (visitorId && visitorId.length <= 128 && uniqueVisitors.size < 100_000) {
      uniqueVisitors.add(visitorId);
    }
    res.json({
      totalUsers: uniqueVisitors.size,
      totalDownloads: serverTotalDownloads,
      productDownloads: productDownloadCounts,
    });
  });

  app.post('/api/analytics/download', (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }
    const body = req.body as { productId?: unknown } | undefined;
    const productId =
      body && typeof body.productId === 'string' ? body.productId.trim() : '';
    if (!productId || productId.length > 128) {
      res.status(400).json({ error: 'Mahsulot ID noto‘g‘ri.' });
      return;
    }
    productDownloadCounts[productId] = (productDownloadCounts[productId] ?? 0) + 1;
    serverTotalDownloads += 1;
    res.json({
      productId,
      count: productDownloadCounts[productId],
      totalDownloads: serverTotalDownloads,
    });
  });

  app.post('/api/admin-logout', (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ ok: false });
      return;
    }
    const token = extractSessionToken(req);
    const session = verifySessionToken(token);
    if (session) {
      revokedJtis.add(session.jti);
    }
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  const isSuperAdminRequest = (req: Request): boolean => {
    const callerTg = resolveCallerTelegramId(req);
    if (callerTg === SUPER_ADMIN_TELEGRAM_ID) return true;
    const configured = getConfiguredAdminPassword().length > 0;
    const token = extractSessionToken(req);
    if (configured && verifySessionToken(token)) return true;
    return false;
  };

  app.get('/api/store/products', async (_req: Request, res: Response) => {
    const supabase = getSupabaseClient();
    if (!supabase) {
      res.json({ supabaseConfigured: false, products: [] });
      return;
    }
    try {
      const { data, error } = await supabase
        .from('store_products')
        .select('*')
        .eq('status', 'approved')
        .order('created_at', { ascending: false });

      if (error) {
        res.json({ supabaseConfigured: false, products: [], error: error.message });
        return;
      }
      res.json({
        supabaseConfigured: true,
        products: (data ?? []).map((row) =>
          mapProductRow(row as Record<string, unknown>)
        ),
      });
    } catch {
      res.json({ supabaseConfigured: false, products: [] });
    }
  });

  app.get('/api/store/developer/:telegramId', async (req: Request, res: Response) => {
    const telegramId = String(req.params.telegramId || '').trim();
    if (!/^\d{4,20}$/.test(telegramId)) {
      res.status(400).json({ error: 'Telegram ID noto‘g‘ri.' });
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      res.json({ supabaseConfigured: false, developer: null, products: [] });
      return;
    }
    try {
      const [{ data: devData, error: devError }, { data: prodData }] =
        await Promise.all([
          supabase
            .from('store_developers')
            .select('*')
            .eq('telegram_id', telegramId)
            .maybeSingle(),
          supabase
            .from('store_products')
            .select('*')
            .eq('developer_telegram_id', telegramId)
            .order('created_at', { ascending: false }),
        ]);

      if (devError) {
        res.json({ supabaseConfigured: false, developer: null, products: [] });
        return;
      }

      res.json({
        supabaseConfigured: true,
        developer: devData
          ? mapDeveloperRow(devData as Record<string, unknown>)
          : null,
        products: (prodData ?? []).map((row) =>
          mapProductRow(row as Record<string, unknown>)
        ),
      });
    } catch {
      res.json({ supabaseConfigured: false, developer: null, products: [] });
    }
  });

  app.post('/api/store/developers', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const callerTg = resolveCallerTelegramId(req);
    const rawTgId = String(body?.telegramId ?? callerTg ?? '').trim();
    const fullName = String(body?.fullName ?? '').trim();
    const studioName = String(body?.studioName ?? '').trim();
    const rawUsername = String(body?.telegramUsername ?? '').trim();
    const phoneNumber = String(body?.phoneNumber ?? '').trim();
    const bio = String(body?.bio ?? '').trim();

    if (!/^\d{4,20}$/.test(rawTgId)) {
      res.status(400).json({ error: 'To‘g‘ri Telegram ID kiriting.' });
      return;
    }
    if (fullName.length < 2 || studioName.length < 2) {
      res.status(400).json({ error: 'To‘liq ism va studiya nomini kiriting.' });
      return;
    }
    if (!phoneNumber || phoneNumber.length < 7) {
      res.status(400).json({ error: 'Telefon raqamingizni kiriting.' });
      return;
    }

    const cleanHandle = rawUsername
      .replace(/^https?:\/\/(t\.me|telegram\.me)\//i, '')
      .replace(/^@+/, '')
      .replace(/[^a-zA-Z0-9_]/g, '');
    if (!cleanHandle) {
      res.status(400).json({ error: 'To‘g‘ri Telegram username kiriting.' });
      return;
    }
    const telegramUsername = `@${cleanHandle}`;

    const supabase = getSupabaseClient();
    if (!supabase) {
      const telegramNotify = await sendTelegramAdminNotification({
        fullName,
        studioName,
        telegramUsername,
        telegramId: rawTgId,
        phoneNumber,
        bio,
      });

      res.json({
        supabaseConfigured: false,
        telegramNotified: telegramNotify.sent,
        developer: {
          id: `dev-${rawTgId}`,
          telegramId: rawTgId,
          fullName,
          studioName,
          telegramUsername,
          phoneNumber,
          bio,
          status: 'pending',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    try {
      const now = new Date().toISOString();
      const { data, error } = await supabase
        .from('store_developers')
        .upsert(
          {
            telegram_id: rawTgId,
            full_name: fullName,
            studio_name: studioName,
            telegram_username: telegramUsername,
            phone_number: phoneNumber,
            bio,
            status: 'pending',
            updated_at: now,
          },
          { onConflict: 'telegram_id' }
        )
        .select('*')
        .single();

      if (error || !data) {
        res.status(500).json({ error: error?.message || 'Saqlashda xatolik.' });
        return;
      }

      const telegramNotify = await sendTelegramAdminNotification({
        fullName,
        studioName,
        telegramUsername,
        telegramId: rawTgId,
        phoneNumber,
        bio,
      });

      res.json({
        supabaseConfigured: true,
        telegramNotified: telegramNotify.sent,
        developer: mapDeveloperRow(data as Record<string, unknown>),
      });
    } catch {
      res.status(500).json({ error: 'Supabase bilan aloqa xatosi.' });
    }
  });

  const ALLOWED_IMAGE_MIMES: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
  };

  const ALLOWED_VIDEO_MIMES: Record<string, string> = {
    'video/mp4': 'mp4',
    'video/webm': 'webm',
    'video/quicktime': 'mov',
    'video/ogg': 'ogv',
  };

  app.post(
    '/api/store/upload-media',
    express.raw({
      type: ['image/*', 'video/*', 'application/octet-stream'],
      limit: '48mb',
    }),
    async (req: Request, res: Response) => {
      if (!verifySameOrigin(req)) {
        res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
        return;
      }

      const callerTg = resolveCallerTelegramId(req);
      const adminCaller = isSuperAdminRequest(req);
      const supabase = getSupabaseClient();

      if (!supabase) {
        res.json({ supabaseConfigured: false, url: null });
        return;
      }

      if (!adminCaller) {
        if (!callerTg) {
          res.status(403).json({ error: 'Faqat tasdiqlangan developerlar fayl yuklay oladi.' });
          return;
        }
        const { data: devRow } = await supabase
          .from('store_developers')
          .select('status')
          .eq('telegram_id', callerTg)
          .maybeSingle();

        if (!devRow || devRow.status !== 'approved') {
          res.status(403).json({
            error: 'Faqat tasdiqlangan developerlar fayl yuklay oladi.',
          });
          return;
        }
      }

      const rawMime = (req.get('content-type') || '').split(';')[0].trim().toLowerCase();
      const mediaKind = (req.get('x-media-kind') || 'screenshot').trim().toLowerCase();
      const ext =
        mediaKind === 'video'
          ? ALLOWED_VIDEO_MIMES[rawMime]
          : ALLOWED_IMAGE_MIMES[rawMime];

      if (!ext) {
        res.status(400).json({
          error:
            mediaKind === 'video'
              ? 'Faqat MP4, WebM, MOV yoki OGV video formatlari qabul qilinadi.'
              : 'Faqat PNG, JPG, WEBP yoki GIF rasm formatlari qabul qilinadi.',
        });
        return;
      }

      const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      const maxBytes = mediaKind === 'video' ? 45 * 1024 * 1024 : 8 * 1024 * 1024;
      if (fileBuffer.length === 0 || fileBuffer.length > maxBytes) {
        res.status(400).json({
          error:
            mediaKind === 'video'
              ? 'Video hajmi 45 MB dan oshmasligi kerak.'
              : 'Rasm hajmi 8 MB dan oshmasligi kerak.',
        });
        return;
      }

      const bucketName = (process.env.SUPABASE_STORAGE_BUCKET || 'store-media').trim();
      const safeOwner = adminCaller ? 'official' : `dev-${callerTg}`;
      const objectPath = `${safeOwner}/${mediaKind}-${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;

      try {
        let uploadResult = await supabase.storage
          .from(bucketName)
          .upload(objectPath, fileBuffer, {
            contentType: rawMime,
            upsert: false,
          });

        if (
          uploadResult.error &&
          /bucket/i.test(uploadResult.error.message || '')
        ) {
          await supabase.storage.createBucket(bucketName, { public: true });
          uploadResult = await supabase.storage
            .from(bucketName)
            .upload(objectPath, fileBuffer, {
              contentType: rawMime,
              upsert: false,
            });
        }

        if (uploadResult.error) {
          res.status(500).json({
            error: uploadResult.error.message || 'Faylni yuklab bo‘lmadi.',
          });
          return;
        }

        const { data: publicUrlData } = supabase.storage
          .from(bucketName)
          .getPublicUrl(objectPath);

        res.json({
          supabaseConfigured: true,
          url: publicUrlData.publicUrl,
        });
      } catch {
        res.status(500).json({ error: 'Supabase Storage bilan aloqa xatosi.' });
      }
    }
  );

  app.post('/api/store/products', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const callerTg = resolveCallerTelegramId(req);
    const developerTelegramId = String(
      body?.developerTelegramId ?? callerTg ?? ''
    ).trim();
    const title = String(body?.title ?? '').trim();
    const tagline = String(body?.tagline ?? '').trim();
    const description = String(body?.description ?? tagline).trim();
    const category = String(body?.category ?? 'Mobile Apps').trim();
    const platform = String(body?.platform ?? '').trim();
    const version = String(body?.version ?? 'v1.0.0').trim();
    const iconUrl =
      sanitizeMediaUrl(body?.iconUrl) || String(body?.iconUrl ?? '').trim();
    const screenshots = sanitizeScreenshotsList(
      body?.screenshots,
      body?.screenshotUrl || body?.previewUrl
    );
    const previewUrl =
      sanitizeMediaUrl(body?.previewUrl) || screenshots[0] || '';
    const videoUrl = sanitizeMediaUrl(body?.videoUrl);
    const actionUrl = String(body?.actionUrl ?? '').trim();
    const features = Array.isArray(body?.features)
      ? body.features.map(String)
      : [tagline];
    const requirements = String(body?.requirements ?? platform).trim();
    const authorName = String(body?.authorName ?? 'Developer').trim();
    const authorTelegram = String(body?.authorTelegram ?? '').trim();

    if (!title || !tagline || !/^https?:\/\//i.test(actionUrl)) {
      res.status(400).json({
        error: 'Mahsulot nomi, ta’rifi va to‘g‘ri https:// havolasini kiriting.',
      });
      return;
    }

    const validCategories = [
      'Mobile Apps',
      'PC Apps',
      'Games',
      'Websites',
      'Telegram Bots',
    ];
    if (!validCategories.includes(category)) {
      res.status(400).json({ error: 'Noto‘g‘ri kategoriya.' });
      return;
    }

    const id = `prod-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
    const now = new Date().toISOString();
    const adminCaller = isSuperAdminRequest(req);
    const resolvedSource =
      adminCaller && body?.source === 'official' ? 'official' : 'community';
    const resolvedStatus =
      adminCaller && body?.status === 'approved' ? 'approved' : 'pending';
    const resolvedAuthorName =
      resolvedSource === 'official' ? 'Waney & Co' : authorName;
    const resolvedFeatured = adminCaller ? Boolean(body?.isFeatured) : false;

    const supabase = getSupabaseClient();
    if (!supabase) {
      res.json({
        supabaseConfigured: false,
        product: {
          id,
          title,
          tagline,
          description,
          category,
          platform,
          version,
          iconUrl,
          previewUrl: previewUrl || undefined,
          screenshots,
          videoUrl: videoUrl || undefined,
          actionUrl,
          features,
          requirements,
          isFeatured: resolvedFeatured,
          downloadsCount: 0,
          source: resolvedSource,
          authorName: resolvedAuthorName,
          authorTelegram,
          developerTelegramId,
          status: resolvedStatus,
          createdAt: now,
          updatedAt: now,
        },
      });
      return;
    }

    try {
      if (!isSuperAdminRequest(req)) {
        if (!developerTelegramId) {
          res.status(403).json({ error: 'Developer tasdiqlanmagan.' });
          return;
        }
        const { data: devRow } = await supabase
          .from('store_developers')
          .select('status')
          .eq('telegram_id', developerTelegramId)
          .maybeSingle();

        if (!devRow || devRow.status !== 'approved') {
          res.status(403).json({
            error: 'Faqat tasdiqlangan developerlar mahsulot joylay oladi.',
          });
          return;
        }
      }

      const insertPayload: Record<string, unknown> = {
        id,
        title,
        tagline,
        description,
        category,
        platform,
        version,
        icon_url: iconUrl,
        preview_url: previewUrl,
        screenshots,
        video_url: videoUrl || null,
        action_url: actionUrl,
        features,
        requirements,
        is_featured: resolvedFeatured,
        downloads_count: 0,
        source: resolvedSource,
        author_name: resolvedAuthorName,
        author_telegram: authorTelegram,
        developer_telegram_id: developerTelegramId,
        status: resolvedStatus,
        created_at: now,
        updated_at: now,
      };

      let { data, error } = await supabase
        .from('store_products')
        .insert(insertPayload)
        .select('*')
        .single();

      if (error && /video_url/i.test(error.message || '')) {
        delete insertPayload.video_url;
        const retry = await supabase
          .from('store_products')
          .insert(insertPayload)
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error || !data) {
        res.status(500).json({ error: error?.message || 'Saqlashda xatolik.' });
        return;
      }

      res.json({
        supabaseConfigured: true,
        product: mapProductRow(data as Record<string, unknown>),
      });
    } catch {
      res.status(500).json({ error: 'Supabase bilan aloqa xatosi.' });
    }
  });

  app.put('/api/store/products/:id', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }

    const id = String(req.params.id || '').trim();
    if (!id) {
      res.status(400).json({ error: 'Mahsulot ID topilmadi.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const callerTg = resolveCallerTelegramId(req);
    const adminCaller = isSuperAdminRequest(req);

    const title = String(body?.title ?? '').trim();
    const tagline = String(body?.tagline ?? '').trim();
    const description = String(body?.description ?? tagline).trim();
    const category = String(body?.category ?? 'Mobile Apps').trim();
    const platform = String(body?.platform ?? '').trim();
    const version = String(body?.version ?? 'v1.0.0').trim();
    const iconUrl =
      sanitizeMediaUrl(body?.iconUrl) || String(body?.iconUrl ?? '').trim();
    const screenshots = sanitizeScreenshotsList(
      body?.screenshots,
      body?.screenshotUrl || body?.previewUrl
    );
    const previewUrl =
      sanitizeMediaUrl(body?.previewUrl) || screenshots[0] || '';
    const videoUrl = sanitizeMediaUrl(body?.videoUrl);
    const actionUrl = String(body?.actionUrl ?? '').trim();
    const features = Array.isArray(body?.features)
      ? body.features.map(String)
      : [tagline];
    const requirements = String(body?.requirements ?? platform).trim();

    if (!title || !tagline || !/^https?:\/\//i.test(actionUrl)) {
      res.status(400).json({
        error: 'Mahsulot nomi, ta’rifi va to‘g‘ri https:// havolasini kiriting.',
      });
      return;
    }

    const validCategories = [
      'Mobile Apps',
      'PC Apps',
      'Games',
      'Websites',
      'Telegram Bots',
    ];
    if (!validCategories.includes(category)) {
      res.status(400).json({ error: 'Noto‘g‘ri kategoriya.' });
      return;
    }

    const supabase = getSupabaseClient();
    const now = new Date().toISOString();
    if (!supabase) {
      res.json({ supabaseConfigured: false, ok: true });
      return;
    }

    try {
      const { data: existing, error: findErr } = await supabase
        .from('store_products')
        .select('id, developer_telegram_id, source, status, is_featured')
        .eq('id', id)
        .maybeSingle();

      if (findErr || !existing) {
        res.status(404).json({ error: 'Mahsulot topilmadi.' });
        return;
      }

      if (!adminCaller) {
        if (
          !callerTg ||
          String(existing.developer_telegram_id || '') !== callerTg
        ) {
          res.status(403).json({ error: 'Tahrirlash uchun ruxsat berilmagan.' });
          return;
        }
        const { data: devRow } = await supabase
          .from('store_developers')
          .select('status')
          .eq('telegram_id', callerTg)
          .maybeSingle();
        if (!devRow || devRow.status !== 'approved') {
          res.status(403).json({ error: 'Developer tasdiqlanmagan.' });
          return;
        }
      }

      const updatePayload: Record<string, unknown> = {
        title,
        tagline,
        description,
        category,
        platform,
        version,
        icon_url: iconUrl,
        preview_url: previewUrl,
        screenshots,
        video_url: videoUrl || null,
        action_url: actionUrl,
        features,
        requirements,
        updated_at: now,
      };

      if (adminCaller) {
        if (body?.isFeatured !== undefined) {
          updatePayload.is_featured = Boolean(body.isFeatured);
        }
        if (body?.status === 'approved' || body?.status === 'pending' || body?.status === 'rejected') {
          updatePayload.status = body.status;
        }
      }

      let { data, error } = await supabase
        .from('store_products')
        .update(updatePayload)
        .eq('id', id)
        .select('*')
        .single();

      if (error && /video_url/i.test(error.message || '')) {
        delete updatePayload.video_url;
        const retry = await supabase
          .from('store_products')
          .update(updatePayload)
          .eq('id', id)
          .select('*')
          .single();
        data = retry.data;
        error = retry.error;
      }

      if (error || !data) {
        res.status(500).json({ error: error?.message || 'Yangilashda xatolik.' });
        return;
      }

      res.json({
        supabaseConfigured: true,
        product: mapProductRow(data as Record<string, unknown>),
      });
    } catch {
      res.status(500).json({ error: 'Supabase bilan aloqa xatosi.' });
    }
  });

  app.delete('/api/store/products/:id', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    const callerTg = resolveCallerTelegramId(req);
    const supabase = getSupabaseClient();
    if (!supabase) {
      res.json({ supabaseConfigured: false, ok: true });
      return;
    }

    try {
      if (!isSuperAdminRequest(req)) {
        const { data: existing } = await supabase
          .from('store_products')
          .select('developer_telegram_id')
          .eq('id', id)
          .maybeSingle();

        if (
          !existing ||
          !callerTg ||
          String(existing.developer_telegram_id || '') !== callerTg
        ) {
          res.status(403).json({ error: 'Ruxsat berilmagan.' });
          return;
        }
      }

      await supabase.from('store_products').delete().eq('id', id);
      res.json({ supabaseConfigured: true, ok: true });
    } catch {
      res.status(500).json({ error: 'O‘chirishda xatolik.' });
    }
  });

  app.get('/api/store/admin/pending', async (req: Request, res: Response) => {
    if (!isSuperAdminRequest(req)) {
      res.status(403).json({ error: 'Faqat Super Admin uchun ruxsat.' });
      return;
    }
    const supabase = getSupabaseClient();
    if (!supabase) {
      res.json({
        supabaseConfigured: false,
        pendingDevelopers: [],
        pendingProducts: [],
      });
      return;
    }

    try {
      const [{ data: devs }, { data: prods }] = await Promise.all([
        supabase
          .from('store_developers')
          .select('*')
          .eq('status', 'pending')
          .order('created_at', { ascending: false }),
        supabase
          .from('store_products')
          .select('*')
          .eq('status', 'pending')
          .order('created_at', { ascending: false }),
      ]);

      res.json({
        supabaseConfigured: true,
        pendingDevelopers: (devs ?? []).map((row) =>
          mapDeveloperRow(row as Record<string, unknown>)
        ),
        pendingProducts: (prods ?? []).map((row) =>
          mapProductRow(row as Record<string, unknown>)
        ),
      });
    } catch {
      res.status(500).json({ error: 'Moderatsiya ma’lumotlarini olishda xatolik.' });
    }
  });

  app.post(
    '/api/store/admin/moderate-developer',
    async (req: Request, res: Response) => {
      if (!verifySameOrigin(req) || !isSuperAdminRequest(req)) {
        res.status(403).json({ error: 'Faqat Super Admin uchun ruxsat.' });
        return;
      }

      const body = req.body as { telegramId?: unknown; status?: unknown } | undefined;
      const telegramId = String(body?.telegramId ?? '').trim();
      const status = body?.status === 'approved' ? 'approved' : 'rejected';

      const supabase = getSupabaseClient();
      if (!supabase) {
        res.json({ supabaseConfigured: false, ok: true });
        return;
      }

      try {
        const { data, error } = await supabase
          .from('store_developers')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('telegram_id', telegramId)
          .select('*')
          .maybeSingle();

        if (error) {
          res.status(500).json({ error: error.message });
          return;
        }
        res.json({
          supabaseConfigured: true,
          developer: data
            ? mapDeveloperRow(data as Record<string, unknown>)
            : null,
        });
      } catch {
        res.status(500).json({ error: 'Statusni yangilashda xatolik.' });
      }
    }
  );

  app.post(
    '/api/store/admin/moderate-product',
    async (req: Request, res: Response) => {
      if (!verifySameOrigin(req) || !isSuperAdminRequest(req)) {
        res.status(403).json({ error: 'Faqat Super Admin uchun ruxsat.' });
        return;
      }

      const body = req.body as { productId?: unknown; status?: unknown } | undefined;
      const productId = String(body?.productId ?? '').trim();
      const status = body?.status === 'approved' ? 'approved' : 'rejected';

      const supabase = getSupabaseClient();
      if (!supabase) {
        res.json({ supabaseConfigured: false, ok: true });
        return;
      }

      try {
        const { data, error } = await supabase
          .from('store_products')
          .update({ status, updated_at: new Date().toISOString() })
          .eq('id', productId)
          .select('*')
          .maybeSingle();

        if (error) {
          res.status(500).json({ error: error.message });
          return;
        }
        res.json({
          supabaseConfigured: true,
          product: data ? mapProductRow(data as Record<string, unknown>) : null,
        });
      } catch {
        res.status(500).json({ error: 'Mahsulot statusini yangilashda xatolik.' });
      }
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    if (process.env.DISABLE_HMR === 'true') {
      app.get('/@vite/client', (_req: Request, res: Response) => {
        res.type('application/javascript').send(`
const sheetsMap = new Map();
const linkSheetsMap = new Map();
if (typeof document !== 'undefined') {
  document.querySelectorAll('style[data-vite-dev-id]').forEach((el) => {
    sheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
  document.querySelectorAll('link[rel="stylesheet"][data-vite-dev-id]').forEach((el) => {
    linkSheetsMap.set(el.getAttribute('data-vite-dev-id'), el);
  });
}
export function updateStyle(id, content) {
  if (linkSheetsMap.has(id)) return;
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  if (linkSheetsMap.has(id)) {
    document.querySelectorAll(\`link[rel="stylesheet"][data-vite-dev-id="\${CSS.escape(id)}"]\`).forEach((el) => el.remove());
    linkSheetsMap.delete(id);
  }
  const style = sheetsMap.get(id);
  if (style) {
    style.remove();
    sheetsMap.delete(id);
  }
}
export function injectQuery(url) {
  return url;
}
export function createHotContext() {
  const noop = () => {};
  return {
    data: {},
    accept: noop,
    acceptExports: noop,
    dispose: noop,
    prune: noop,
    decline: noop,
    invalidate: noop,
    on: noop,
    off: noop,
    send: noop,
  };
}
export class ErrorOverlay extends HTMLElement {}
`);
      });
    }

    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(process.env.DISABLE_HMR === 'true'
          ? { hmr: false, ws: false }
          : {}),
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
