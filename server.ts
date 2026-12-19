import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express, { type Request, type Response } from 'express';
import { neon, type NeonQueryFunction } from '@neondatabase/serverless';

const PORT = Number(process.env.PORT) || 3000;
const COOKIE_NAME = 'waney_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours
const SESSION_SECRET = process.env.SESSION_SECRET
  ? crypto.createHash('sha256').update(process.env.SESSION_SECRET).digest()
  : crypto.randomBytes(32);
const revokedJtis = new Set<string>();
const SUPER_ADMIN_TELEGRAM_ID = '8764505239';

type SqlClient = NeonQueryFunction<false, false>;

interface ColumnMeta {
  dataType: string;
  udtName: string;
  isNullable: boolean;
  hasDefault: boolean;
}

interface SchemaMeta {
  waneyUsers: Map<string, ColumnMeta>;
  mediaVault: Map<string, ColumnMeta>;
  storeApps: Map<string, ColumnMeta>;
  analytics: Map<string, ColumnMeta>;
}

const WANEY_USERS_SELECT_COLUMNS =
  'id, telegram_id, full_name, studio_name, telegram_username, phone_number, bio, role, status, lang, rules_accepted, created_at, updated_at';

const STORE_APPS_SELECT_COLUMNS =
  'id, title, tagline, description, category, platform, version, icon_url, icon_file_id, preview_url, screenshot_url, screenshots, action_url, app_url, android_url, windows_url, mac_url, features, requirements, is_featured, is_spotlight, downloads_count, source, author_name, author_telegram, developer_telegram_id, developer_id, status, created_at, updated_at';

let cachedSqlUrl = '';
let cachedSqlClient: SqlClient | null = null;
let cachedSchemaPromise: Promise<SchemaMeta> | null = null;

function getErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  return String(err);
}

function isNumericColumnType(dataType: string): boolean {
  return (
    dataType === 'bigint' ||
    dataType === 'integer' ||
    dataType === 'smallint' ||
    dataType === 'numeric' ||
    dataType === 'decimal'
  );
}

function toDigitsOrDefault(
  value: unknown,
  fallback = SUPER_ADMIN_TELEGRAM_ID
): string {
  const digits = String(value ?? '').replace(/\D/g, '');
  return digits || fallback;
}

function getSql(): SqlClient | null {
  const databaseUrl = (process.env.DATABASE_URL || '').trim();
  if (!databaseUrl) return null;
  if (cachedSqlClient && cachedSqlUrl === databaseUrl) {
    return cachedSqlClient;
  }
  cachedSqlUrl = databaseUrl;
  cachedSqlClient = neon(databaseUrl);
  cachedSchemaPromise = null;
  return cachedSqlClient;
}

async function ensureTables(sql: SqlClient): Promise<SchemaMeta> {
  if (cachedSchemaPromise) {
    return cachedSchemaPromise;
  }

  cachedSchemaPromise = (async () => {
    await sql`
      CREATE TABLE IF NOT EXISTS waney_users (
        id TEXT PRIMARY KEY,
        telegram_id TEXT UNIQUE NOT NULL,
        full_name TEXT NOT NULL DEFAULT '',
        studio_name TEXT NOT NULL DEFAULT '',
        telegram_username TEXT NOT NULL DEFAULT '',
        phone_number TEXT NOT NULL DEFAULT '',
        bio TEXT NOT NULL DEFAULT '',
        role TEXT NOT NULL DEFAULT 'developer',
        status TEXT NOT NULL DEFAULT 'pending',
        lang TEXT NOT NULL DEFAULT 'uz',
        rules_accepted BOOLEAN NOT NULL DEFAULT FALSE,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS media_vault (
        id TEXT PRIMARY KEY,
        file_id TEXT UNIQUE NOT NULL,
        file_unique_id TEXT,
        kind TEXT NOT NULL DEFAULT 'screenshot',
        mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
        file_size INTEGER NOT NULL DEFAULT 0,
        telegram_id TEXT,
        channel_id TEXT,
        message_id BIGINT,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS store_apps (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL DEFAULT '',
        tagline TEXT NOT NULL DEFAULT '',
        description TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'Mobile Apps',
        platform TEXT NOT NULL DEFAULT '',
        version TEXT NOT NULL DEFAULT 'v1.0.0',
        icon_url TEXT NOT NULL DEFAULT '',
        icon_file_id TEXT,
        preview_url TEXT,
        screenshot_url TEXT,
        screenshots JSONB NOT NULL DEFAULT '[]'::jsonb,
        action_url TEXT NOT NULL DEFAULT '',
        app_url TEXT,
        android_url TEXT,
        windows_url TEXT,
        mac_url TEXT,
        features JSONB NOT NULL DEFAULT '[]'::jsonb,
        requirements TEXT NOT NULL DEFAULT '',
        is_featured BOOLEAN NOT NULL DEFAULT FALSE,
        is_spotlight BOOLEAN NOT NULL DEFAULT FALSE,
        downloads_count INTEGER NOT NULL DEFAULT 0,
        source TEXT NOT NULL DEFAULT 'community',
        author_name TEXT NOT NULL DEFAULT 'Waney & Co',
        author_telegram TEXT,
        developer_telegram_id TEXT,
        developer_id TEXT,
        status TEXT NOT NULL DEFAULT 'pending',
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS analytics (
        id TEXT PRIMARY KEY,
        visitor_id TEXT,
        event_type TEXT NOT NULL DEFAULT 'visit',
        product_id TEXT,
        downloads_count INTEGER NOT NULL DEFAULT 0,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await sql`
      CREATE TABLE IF NOT EXISTS store_settings (
        key TEXT PRIMARY KEY,
        value JSONB NOT NULL DEFAULT '{}'::jsonb,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;

    await Promise.all([
      sql`
        ALTER TABLE waney_users
          ADD COLUMN IF NOT EXISTS id TEXT,
          ADD COLUMN IF NOT EXISTS telegram_id TEXT,
          ADD COLUMN IF NOT EXISTS full_name TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS studio_name TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS telegram_username TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS phone_number TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS bio TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS role TEXT NOT NULL DEFAULT 'developer',
          ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending',
          ADD COLUMN IF NOT EXISTS lang TEXT NOT NULL DEFAULT 'uz',
          ADD COLUMN IF NOT EXISTS rules_accepted BOOLEAN NOT NULL DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      `,
      sql`
        ALTER TABLE store_apps
          ADD COLUMN IF NOT EXISTS id TEXT,
          ADD COLUMN IF NOT EXISTS title TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS tagline TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS description TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS category TEXT NOT NULL DEFAULT 'Mobile Apps',
          ADD COLUMN IF NOT EXISTS platform TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS version TEXT NOT NULL DEFAULT 'v1.0.0',
          ADD COLUMN IF NOT EXISTS icon_url TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS icon_file_id TEXT,
          ADD COLUMN IF NOT EXISTS preview_url TEXT,
          ADD COLUMN IF NOT EXISTS screenshot_url TEXT,
          ADD COLUMN IF NOT EXISTS screenshots JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS action_url TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS app_url TEXT,
          ADD COLUMN IF NOT EXISTS android_url TEXT,
          ADD COLUMN IF NOT EXISTS windows_url TEXT,
          ADD COLUMN IF NOT EXISTS mac_url TEXT,
          ADD COLUMN IF NOT EXISTS features JSONB NOT NULL DEFAULT '[]'::jsonb,
          ADD COLUMN IF NOT EXISTS requirements TEXT NOT NULL DEFAULT '',
          ADD COLUMN IF NOT EXISTS is_featured BOOLEAN NOT NULL DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS is_spotlight BOOLEAN NOT NULL DEFAULT FALSE,
          ADD COLUMN IF NOT EXISTS downloads_count INTEGER NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'community',
          ADD COLUMN IF NOT EXISTS author_name TEXT NOT NULL DEFAULT 'Waney & Co',
          ADD COLUMN IF NOT EXISTS author_telegram TEXT,
          ADD COLUMN IF NOT EXISTS developer_telegram_id TEXT,
          ADD COLUMN IF NOT EXISTS developer_id TEXT,
          ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'pending',
          ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      `,
      sql`
        ALTER TABLE media_vault
          ADD COLUMN IF NOT EXISTS id TEXT,
          ADD COLUMN IF NOT EXISTS file_id TEXT,
          ADD COLUMN IF NOT EXISTS file_unique_id TEXT,
          ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'screenshot',
          ADD COLUMN IF NOT EXISTS mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
          ADD COLUMN IF NOT EXISTS file_size INTEGER NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS telegram_id TEXT,
          ADD COLUMN IF NOT EXISTS channel_id TEXT,
          ADD COLUMN IF NOT EXISTS message_id BIGINT,
          ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      `,
      sql`
        ALTER TABLE analytics
          ADD COLUMN IF NOT EXISTS id TEXT,
          ADD COLUMN IF NOT EXISTS visitor_id TEXT,
          ADD COLUMN IF NOT EXISTS event_type TEXT NOT NULL DEFAULT 'visit',
          ADD COLUMN IF NOT EXISTS product_id TEXT,
          ADD COLUMN IF NOT EXISTS downloads_count INTEGER NOT NULL DEFAULT 0,
          ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      `,
    ]);

    // Remove strict foreign key constraints on store_apps and ensure developer_id is TEXT when alterable
    await sql`
      DO $$
      DECLARE r RECORD;
      BEGIN
        FOR r IN (
          SELECT conname
          FROM pg_constraint
          WHERE conrelid = 'store_apps'::regclass
            AND contype = 'f'
        ) LOOP
          EXECUTE 'ALTER TABLE store_apps DROP CONSTRAINT IF EXISTS ' || quote_ident(r.conname);
        END LOOP;
      END $$;
    `;

    await sql`
      DO $$
      DECLARE dt TEXT;
      BEGIN
        SELECT data_type INTO dt
        FROM information_schema.columns
        WHERE table_schema = current_schema()
          AND table_name = 'store_apps'
          AND column_name = 'developer_id';
        IF dt IS NOT NULL AND dt NOT IN ('text', 'character varying') THEN
          BEGIN
            ALTER TABLE store_apps ALTER COLUMN developer_id TYPE TEXT USING developer_id::TEXT;
          EXCEPTION WHEN OTHERS THEN
            NULL;
          END;
        END IF;
      END $$;
    `;

    const cols = await sql`
      SELECT table_name, column_name, data_type, udt_name, is_nullable, column_default
      FROM information_schema.columns
      WHERE table_schema = current_schema()
        AND table_name IN ('waney_users', 'media_vault', 'store_apps', 'analytics')
    `;

    const meta: SchemaMeta = {
      waneyUsers: new Map(),
      mediaVault: new Map(),
      storeApps: new Map(),
      analytics: new Map(),
    };

    for (const row of cols as Array<Record<string, unknown>>) {
      const tableName = String(row.table_name || '');
      const colName = String(row.column_name || '');
      const colInfo: ColumnMeta = {
        dataType: String(row.data_type || '').toLowerCase(),
        udtName: String(row.udt_name || '').toLowerCase(),
        isNullable: String(row.is_nullable || '').toUpperCase() === 'YES',
        hasDefault: row.column_default !== null && row.column_default !== undefined,
      };
      if (tableName === 'waney_users') meta.waneyUsers.set(colName, colInfo);
      else if (tableName === 'media_vault') meta.mediaVault.set(colName, colInfo);
      else if (tableName === 'store_apps') meta.storeApps.set(colName, colInfo);
      else if (tableName === 'analytics') meta.analytics.set(colName, colInfo);
    }

    // Relax NOT NULL on legacy store_apps columns that have no default value (e.g. developer_id)
    for (const [colName, colInfo] of meta.storeApps.entries()) {
      if (
        colName !== 'id' &&
        !colInfo.isNullable &&
        !colInfo.hasDefault &&
        /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(colName)
      ) {
        try {
          await sql.query(`ALTER TABLE store_apps ALTER COLUMN "${colName}" DROP NOT NULL`);
          colInfo.isNullable = true;
        } catch {
          // Ignore if column belongs to a primary key or cannot be altered
        }
      }
    }

    return meta;
  })().catch((err) => {
    console.error('[ensureTables]', getErrorMessage(err));
    cachedSchemaPromise = null;
    throw err;
  });

  return cachedSchemaPromise;
}

function getTelegramVaultConfig(): { botToken: string; channelId: string } | null {
  const botToken = (process.env.TG_VAULT_BOT_TOKEN || '').trim();
  const channelId = (process.env.TG_VAULT_CHANNEL_ID || '').trim();
  if (!botToken || !channelId) return null;
  return { botToken, channelId };
}

function isTelegramFileId(value: string): boolean {
  return /^[A-Za-z0-9_=+-]{10,512}$/.test(value);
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
  const telegramId = String(row.telegram_id ?? '');
  const isSuperAdminRow =
    telegramId === SUPER_ADMIN_TELEGRAM_ID || row.role === 'super_admin';
  const rawStatus = row.status;
  const rawRole = row.role;
  const status =
    rawStatus === 'rejected' || rawRole === 'rejected'
      ? 'rejected'
      : rawStatus === 'approved' ||
        rawRole === 'developer' ||
        (isSuperAdminRow && !rawStatus)
      ? 'approved'
      : 'pending';

  return {
    id: String(row.id ?? `dev-${telegramId}`),
    telegramId,
    fullName: String(row.full_name ?? row.name ?? ''),
    studioName: String(row.studio_name ?? ''),
    telegramUsername: String(row.telegram_username ?? row.username ?? ''),
    phoneNumber: String(row.phone_number ?? ''),
    bio: String(row.bio ?? ''),
    status,
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: row.updated_at ? String(row.updated_at) : undefined,
  };
}

function sanitizeMediaUrl(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  if (isTelegramFileId(val)) {
    return `/api/media/${encodeURIComponent(val)}`;
  }
  if (val.startsWith('/') && !val.startsWith('//')) return val;
  if (/^https?:\/\//i.test(val)) return val;
  if (
    /^data:image\/(png|jpeg|jpg|webp|gif|avif|heic|heif);base64,[a-zA-Z0-9+/=]+$/i.test(
      val
    )
  ) {
    return val;
  }
  return '';
}

function toStoredMediaValue(raw: unknown): string {
  const val = String(raw ?? '').trim();
  if (!val) return '';
  const proxyMatch = val.match(/^\/api\/media\/([^/?#]+)$/);
  if (proxyMatch) {
    try {
      const decoded = decodeURIComponent(proxyMatch[1]);
      if (isTelegramFileId(decoded)) return decoded;
    } catch {
      // Ignore malformed URI components
    }
  }
  if (isTelegramFileId(val)) {
    return val;
  }
  return sanitizeMediaUrl(val);
}

function parseArrayColumn(raw: unknown): unknown[] {
  if (Array.isArray(raw)) return raw;
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed;
    } catch {
      // Ignore non-JSON strings
    }
  }
  return [];
}

function sanitizeScreenshotsList(rawList: unknown, fallbackSingle?: unknown): string[] {
  const parsed = parseArrayColumn(rawList);
  const arr = parsed.map((item) => sanitizeMediaUrl(item)).filter(Boolean);
  const unique = Array.from(new Set(arr)).slice(0, 3);
  if (unique.length > 0) return unique;
  const fallback = sanitizeMediaUrl(fallbackSingle);
  return fallback ? [fallback] : [];
}

function toStoredScreenshotsList(rawList: unknown, fallbackSingle?: unknown): string[] {
  const parsed = parseArrayColumn(rawList);
  const arr = parsed.map((item) => toStoredMediaValue(item)).filter(Boolean);
  const unique = Array.from(new Set(arr)).slice(0, 3);
  if (unique.length > 0) return unique;
  const fallback = toStoredMediaValue(fallbackSingle);
  return fallback ? [fallback] : [];
}

function mapProductRow(row: Record<string, unknown>) {
  const legacySingle = row.screenshot_url || row.preview_url;
  const screenshots = sanitizeScreenshotsList(row.screenshots, legacySingle);
  const previewUrl =
    sanitizeMediaUrl(row.preview_url) ||
    screenshots[0] ||
    sanitizeMediaUrl(row.screenshot_url) ||
    undefined;
  const rawIcon = row.icon_url ?? row.icon_file_id ?? '';
  const features = parseArrayColumn(row.features).map(String);

  const safeOptUrl = (v: unknown): string | undefined => {
    const s = String(v ?? '').trim();
    return s && /^https?:\/\/[^\s]+$/i.test(s) ? s : undefined;
  };

  return {
    id: String(row.id ?? ''),
    title: String(row.title ?? ''),
    tagline: String(row.tagline ?? ''),
    description: String(row.description ?? ''),
    category: String(row.category ?? 'Mobile Apps'),
    platform: String(row.platform ?? ''),
    version: String(row.version ?? ''),
    iconUrl: sanitizeMediaUrl(rawIcon) || String(rawIcon ?? ''),
    previewUrl,
    screenshotUrl: sanitizeMediaUrl(row.screenshot_url) || undefined,
    screenshots,
    actionUrl: String(row.action_url ?? row.app_url ?? ''),
    androidUrl: safeOptUrl(row.android_url),
    windowsUrl: safeOptUrl(row.windows_url),
    macUrl: safeOptUrl(row.mac_url),
    features,
    requirements: String(row.requirements ?? ''),
    isFeatured: Boolean(row.is_featured || row.is_spotlight),
    downloadsCount:
      typeof row.downloads_count === 'number'
        ? row.downloads_count
        : Number(row.downloads_count ?? 0) || 0,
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

  async function readAnalyticsSnapshot(sql: SqlClient | null): Promise<{
    totalUsers: number;
    totalDownloads: number;
    productDownloads: Record<string, number>;
  }> {
    if (!sql) {
      return {
        totalUsers: uniqueVisitors.size,
        totalDownloads: serverTotalDownloads,
        productDownloads: productDownloadCounts,
      };
    }

    try {
      await ensureTables(sql);
      const [visitRows, downloadRows] = await Promise.all([
        sql`
          SELECT COUNT(DISTINCT visitor_id)::int AS total_users
          FROM analytics
          WHERE event_type = 'visit' AND visitor_id IS NOT NULL
        `,
        sql`
          SELECT product_id, COALESCE(SUM(GREATEST(downloads_count, 1)), 0)::int AS count
          FROM analytics
          WHERE event_type = 'download' AND product_id IS NOT NULL
          GROUP BY product_id
        `,
      ]);

      const dbUsers = Number(
        (visitRows as Array<Record<string, unknown>>)[0]?.total_users ?? 0
      );
      const mergedDownloads: Record<string, number> = { ...productDownloadCounts };
      let dbTotalDownloads = 0;
      for (const row of downloadRows as Array<Record<string, unknown>>) {
        const pid = String(row.product_id || '').trim();
        const cnt = Number(row.count ?? 0) || 0;
        if (pid) {
          mergedDownloads[pid] = Math.max(mergedDownloads[pid] ?? 0, cnt);
          dbTotalDownloads += cnt;
        }
      }

      return {
        totalUsers: Math.max(uniqueVisitors.size, dbUsers),
        totalDownloads: Math.max(serverTotalDownloads, dbTotalDownloads),
        productDownloads: mergedDownloads,
      };
    } catch (err) {
      console.error('[analytics snapshot]', getErrorMessage(err));
      return {
        totalUsers: uniqueVisitors.size,
        totalDownloads: serverTotalDownloads,
        productDownloads: productDownloadCounts,
      };
    }
  }

  app.get('/api/analytics', async (_req: Request, res: Response) => {
    const snapshot = await readAnalyticsSnapshot(getSql());
    res.json(snapshot);
  });

  app.post('/api/analytics/visit', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }
    const body = req.body as { visitorId?: unknown } | undefined;
    const visitorId =
      body && typeof body.visitorId === 'string' ? body.visitorId.trim() : '';
    if (visitorId && visitorId.length <= 128 && uniqueVisitors.size < 100_000) {
      uniqueVisitors.add(visitorId);
      const sql = getSql();
      if (sql) {
        try {
          const meta = await ensureTables(sql);
          const existing = (await sql`
            SELECT id FROM analytics
            WHERE event_type = 'visit' AND visitor_id = ${visitorId}
            LIMIT 1
          `) as Array<Record<string, unknown>>;
          if (existing.length === 0) {
            const idCol = meta.analytics.get('id');
            if (idCol && !idCol.hasDefault) {
              const rowId =
                idCol.dataType === 'uuid'
                  ? crypto.randomUUID()
                  : `visit-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
              await sql`
                INSERT INTO analytics (id, visitor_id, event_type, downloads_count)
                VALUES (${rowId}, ${visitorId}, 'visit', 0)
              `;
            } else {
              await sql`
                INSERT INTO analytics (visitor_id, event_type, downloads_count)
                VALUES (${visitorId}, 'visit', 0)
              `;
            }
          }
        } catch (err) {
          console.error('[POST /api/analytics/visit]', getErrorMessage(err));
        }
      }
    }
    const snapshot = await readAnalyticsSnapshot(getSql());
    res.json(snapshot);
  });

  app.post('/api/analytics/download', async (req: Request, res: Response) => {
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

    const sql = getSql();
    if (sql) {
      try {
        const meta = await ensureTables(sql);
        const idCol = meta.analytics.get('id');
        if (idCol && !idCol.hasDefault) {
          const rowId =
            idCol.dataType === 'uuid'
              ? crypto.randomUUID()
              : `dl-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
          await sql`
            INSERT INTO analytics (id, event_type, product_id, downloads_count)
            VALUES (${rowId}, 'download', ${productId}, 1)
          `;
        } else {
          await sql`
            INSERT INTO analytics (event_type, product_id, downloads_count)
            VALUES ('download', ${productId}, 1)
          `;
        }
      } catch (err) {
        console.error('[POST /api/analytics/download]', getErrorMessage(err));
      }
    }

    const snapshot = await readAnalyticsSnapshot(sql);
    res.json({
      productId,
      count: snapshot.productDownloads[productId] ?? productDownloadCounts[productId],
      totalDownloads: snapshot.totalDownloads,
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

  const isApprovedDeveloper = async (
    sql: SqlClient,
    telegramId: string
  ): Promise<boolean> => {
    if (!telegramId) return false;
    if (telegramId === SUPER_ADMIN_TELEGRAM_ID) return true;
    await ensureTables(sql);
    const rows = (await sql`
      SELECT status, role FROM waney_users
      WHERE telegram_id::text = ${telegramId}
      LIMIT 1
    `) as Array<Record<string, unknown>>;
    return Boolean(
      rows[0] &&
        (rows[0].status === 'approved' || rows[0].role === 'developer')
    );
  };

  app.get('/api/store/products', async (_req: Request, res: Response) => {
    const sql = getSql();
    if (!sql) {
      res.json({ dbConfigured: false, products: [] });
      return;
    }
    try {
      await ensureTables(sql);
      const rows = (await sql.query(
        `SELECT ${STORE_APPS_SELECT_COLUMNS}
         FROM store_apps
         WHERE status = 'approved'
         ORDER BY created_at DESC`
      )) as Array<Record<string, unknown>>;

      res.json({
        dbConfigured: true,
        products: rows.map((row) => mapProductRow(row)),
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[GET /api/store/products]', msg);
      res.status(500).json({
        dbConfigured: false,
        products: [],
        error: msg,
      });
    }
  });

  app.get('/api/store/developer/:telegramId', async (req: Request, res: Response) => {
    const telegramId = String(req.params.telegramId || '').trim();
    if (!/^\d{4,20}$/.test(telegramId)) {
      res.status(400).json({ error: 'Telegram ID noto‘g‘ri.' });
      return;
    }
    const sql = getSql();
    if (!sql) {
      res.json({ dbConfigured: false, developer: null, products: [] });
      return;
    }
    try {
      await ensureTables(sql);
      const [devRows, prodRows] = await Promise.all([
        sql.query(
          `SELECT ${WANEY_USERS_SELECT_COLUMNS}
           FROM waney_users
           WHERE telegram_id::text = $1
           LIMIT 1`,
          [telegramId]
        ),
        sql.query(
          `SELECT ${STORE_APPS_SELECT_COLUMNS}
           FROM store_apps
           WHERE developer_telegram_id::text = $1
           ORDER BY created_at DESC`,
          [telegramId]
        ),
      ]);

      const devList = devRows as Array<Record<string, unknown>>;
      const prodList = prodRows as Array<Record<string, unknown>>;

      res.json({
        dbConfigured: true,
        developer: devList[0] ? mapDeveloperRow(devList[0]) : null,
        products: prodList.map((row) => mapProductRow(row)),
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[GET /api/store/developer/:telegramId]', msg);
      res.status(500).json({
        dbConfigured: false,
        developer: null,
        products: [],
        error: msg,
      });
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

    const sql = getSql();
    if (!sql) {
      const telegramNotify = await sendTelegramAdminNotification({
        fullName,
        studioName,
        telegramUsername,
        telegramId: rawTgId,
        phoneNumber,
        bio,
      });

      res.json({
        dbConfigured: false,
        telegramNotified: telegramNotify.sent,
        developer: {
          id: `dev-${rawTgId}`,
          telegramId: rawTgId,
          fullName,
          studioName,
          telegramUsername,
          phoneNumber,
          bio,
          status: rawTgId === SUPER_ADMIN_TELEGRAM_ID ? 'approved' : 'pending',
          createdAt: new Date().toISOString(),
        },
      });
      return;
    }

    try {
      const meta = await ensureTables(sql);
      const userCols = meta.waneyUsers;
      const now = new Date().toISOString();
      const targetStatus =
        rawTgId === SUPER_ADMIN_TELEGRAM_ID ? 'approved' : 'pending';

      const existingRows = (await sql.query(
        `SELECT ${WANEY_USERS_SELECT_COLUMNS}
         FROM waney_users
         WHERE telegram_id::text = $1
         LIMIT 1`,
        [rawTgId]
      )) as Array<Record<string, unknown>>;

      let savedRows: Array<Record<string, unknown>>;

      if (existingRows[0]) {
        const updateMap: Record<string, unknown> = {
          full_name: fullName,
          studio_name: studioName,
          telegram_username: telegramUsername,
          phone_number: phoneNumber,
          bio,
          status: targetStatus,
          updated_at: now,
        };
        const setClauses: string[] = [];
        const updateVals: unknown[] = [];
        let paramIdx = 1;
        for (const [col, val] of Object.entries(updateMap)) {
          if (userCols.has(col)) {
            setClauses.push(`${col} = $${paramIdx}`);
            updateVals.push(val);
            paramIdx += 1;
          }
        }
        updateVals.push(rawTgId);
        savedRows = (await sql.query(
          `UPDATE waney_users
           SET ${setClauses.join(', ')}
           WHERE telegram_id::text = $${paramIdx}
           RETURNING ${WANEY_USERS_SELECT_COLUMNS}`,
          updateVals
        )) as Array<Record<string, unknown>>;
      } else {
        const insertCols: string[] = [];
        const insertVals: unknown[] = [];

        const idCol = userCols.get('id');
        if (idCol && !idCol.hasDefault) {
          insertCols.push('id');
          insertVals.push(
            idCol.dataType === 'uuid'
              ? crypto.randomUUID()
              : toDigitsOrDefault(rawTgId)
          );
        }

        const tgCol = userCols.get('telegram_id');
        const safeTgVal =
          tgCol && isNumericColumnType(tgCol.dataType)
            ? toDigitsOrDefault(rawTgId)
            : toDigitsOrDefault(rawTgId);

        const candidateMap: Record<string, unknown> = {
          telegram_id: safeTgVal,
          full_name: fullName,
          studio_name: studioName,
          telegram_username: telegramUsername,
          phone_number: phoneNumber,
          bio,
          role: safeTgVal === SUPER_ADMIN_TELEGRAM_ID ? 'super_admin' : 'developer',
          status: targetStatus,
          created_at: now,
          updated_at: now,
        };

        for (const [col, val] of Object.entries(candidateMap)) {
          if (userCols.has(col)) {
            insertCols.push(col);
            insertVals.push(val);
          }
        }

        const placeholders = insertCols.map((_, idx) => `$${idx + 1}`).join(', ');
        savedRows = (await sql.query(
          `INSERT INTO waney_users (${insertCols.join(', ')})
           VALUES (${placeholders})
           RETURNING ${WANEY_USERS_SELECT_COLUMNS}`,
          insertVals
        )) as Array<Record<string, unknown>>;
      }

      if (!savedRows[0]) {
        res.status(500).json({ error: 'Saqlashda xatolik.' });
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
        dbConfigured: true,
        telegramNotified: telegramNotify.sent,
        developer: mapDeveloperRow(savedRows[0]),
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[POST /api/store/developers]', msg);
      cachedSchemaPromise = null;
      res.status(500).json({ error: msg });
    }
  });

  const ALLOWED_IMAGE_MIMES: Record<string, string> = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/gif': 'gif',
    'image/avif': 'avif',
    'image/heic': 'heic',
    'image/heif': 'heif',
  };

  const SAFE_IMAGE_EXTS = new Set([
    'png',
    'jpg',
    'jpeg',
    'webp',
    'gif',
    'avif',
    'heic',
    'heif',
  ]);

  function hasValidImageMagicBytes(buf: Buffer): boolean {
    if (buf.length < 4) return false;
    // PNG: 89 50 4E 47
    if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
      return true;
    }
    // JPEG: FF D8 FF
    if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
      return true;
    }
    // GIF: 47 49 46 38
    if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
      return true;
    }
    // WEBP: RIFF....WEBP
    if (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return true;
    }
    // ISO BMFF (AVIF / HEIC / HEIF): ....ftyp
    if (buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
      return true;
    }
    return false;
  }

  function detectImageMimeFromBuffer(buf: Buffer): string {
    if (buf.length >= 4) {
      if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) {
        return 'image/png';
      }
      if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
        return 'image/jpeg';
      }
      if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
        return 'image/gif';
      }
    }
    if (
      buf.length >= 12 &&
      buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buf.subarray(8, 12).toString('ascii') === 'WEBP'
    ) {
      return 'image/webp';
    }
    if (buf.length >= 12 && buf.subarray(4, 8).toString('ascii') === 'ftyp') {
      return 'image/avif';
    }
    return '';
  }

  const telegramFilePathCache = new Map<
    string,
    { filePath: string; expiresAt: number }
  >();

  const rawUploadParser = express.raw({
    type: ['image/*', 'application/octet-stream'],
    limit: '12mb',
  });

  const handleUploadMedia = async (req: Request, res: Response): Promise<void> => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }

    const vault = getTelegramVaultConfig();
    if (!vault) {
      res.json({ configured: false, url: null });
      return;
    }

      const callerTg = resolveCallerTelegramId(req);
      const adminCaller = isSuperAdminRequest(req);
      const sql = getSql();

      try {
        if (!adminCaller) {
          if (!callerTg || !sql) {
            res.status(403).json({
              error: 'Faqat tasdiqlangan developerlar fayl yuklay oladi.',
            });
            return;
          }
          const approved = await isApprovedDeveloper(sql, callerTg);
          if (!approved) {
            res.status(403).json({
              error: 'Faqat tasdiqlangan developerlar fayl yuklay oladi.',
            });
            return;
          }
        }

        const rawMime = (req.get('content-type') || '')
          .split(';')[0]
          .trim()
          .toLowerCase();
        const rawKind = (req.get('x-media-kind') || 'screenshot')
          .trim()
          .toLowerCase();
        const mediaKind = rawKind === 'icon' ? 'icon' : 'screenshot';
        const rawExtHeader = (req.get('x-file-ext') || '')
          .replace(/[^a-z0-9]/gi, '')
          .toLowerCase();
        const ext =
          ALLOWED_IMAGE_MIMES[rawMime] ||
          (SAFE_IMAGE_EXTS.has(rawExtHeader) ? rawExtHeader : '');

        if (!ext) {
          res.status(400).json({
            error: 'Qo‘llab-quvvatlanadigan rasm fayl tanlang (PNG, JPG, WEBP).',
          });
          return;
        }

        const resolvedContentType =
          rawMime &&
          rawMime !== 'application/octet-stream' &&
          rawMime.startsWith('image/')
            ? rawMime
            : `image/${ext === 'jpg' ? 'jpeg' : ext}`;

        const fileBuffer = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
        const maxBytes = 10 * 1024 * 1024;
        if (fileBuffer.length === 0 || fileBuffer.length > maxBytes) {
          res.status(400).json({
            error: 'Rasm hajmi 10 MB dan oshmasligi kerak.',
          });
          return;
        }

        if (!hasValidImageMagicBytes(fileBuffer)) {
          res.status(400).json({
            error: 'Yaroqsiz rasm fayli aniqlandi.',
          });
          return;
        }

        const formData = new FormData();
        formData.append('chat_id', vault.channelId);
        formData.append('disable_notification', 'true');
        formData.append(
          'caption',
          `Waney & Co Store | ${mediaKind} | ${adminCaller ? SUPER_ADMIN_TELEGRAM_ID : callerTg}`
        );
        formData.append(
          'document',
          new Blob([new Uint8Array(fileBuffer)], { type: resolvedContentType }),
          `${mediaKind}-${Date.now()}.${ext}`
        );

        const tgRes = await fetch(
          `https://api.telegram.org/bot${vault.botToken}/sendDocument`,
          {
            method: 'POST',
            body: formData,
          }
        );

        const tgJson = (await tgRes.json().catch(() => ({}))) as {
          ok?: boolean;
          description?: string;
          result?: {
            message_id?: number;
            document?: {
              file_id?: string;
              file_unique_id?: string;
              file_size?: number;
            };
            photo?: Array<{
              file_id?: string;
              file_unique_id?: string;
              file_size?: number;
            }>;
            animation?: {
              file_id?: string;
              file_unique_id?: string;
              file_size?: number;
            };
            sticker?: {
              file_id?: string;
              file_unique_id?: string;
              file_size?: number;
            };
          };
        };

        const fileId = String(
          tgJson.result?.document?.file_id ||
            tgJson.result?.photo?.at(-1)?.file_id ||
            tgJson.result?.animation?.file_id ||
            tgJson.result?.sticker?.file_id ||
            ''
        ).trim();
        const uploadedMedia =
          tgJson.result?.document ||
          tgJson.result?.photo?.at(-1) ||
          tgJson.result?.animation ||
          tgJson.result?.sticker ||
          null;

        if (!tgRes.ok || !tgJson.ok || !fileId) {
          console.error('[POST /api/upload Telegram error]', {
            status: tgRes.status,
            ok: tgJson.ok,
            description: tgJson.description,
          });
          res.status(502).json({
            success: false,
            error:
              tgJson.description ||
              'Telegram Media Vault ga rasm yuklashda xatolik yuz berdi.',
          });
          return;
        }

        const fileUniqueId = String(uploadedMedia?.file_unique_id || '').trim();
        const messageId =
          typeof tgJson.result?.message_id === 'number'
            ? tgJson.result.message_id
            : null;
        const storedSize =
          typeof uploadedMedia?.file_size === 'number'
            ? uploadedMedia.file_size
            : fileBuffer.length;

        if (!isTelegramFileId(fileId)) {
          res.status(502).json({
            success: false,
            error: 'Telegram Media Vault yaroqsiz file_id qaytardi.',
          });
          return;
        }

        if (sql) {
          try {
            const meta = await ensureTables(sql);
            const existingMedia = (await sql`
              SELECT file_id FROM media_vault WHERE file_id = ${fileId} LIMIT 1
            `) as Array<Record<string, unknown>>;

            if (existingMedia.length === 0) {
              const mvCols = meta.mediaVault;
              const cols: string[] = [];
              const vals: unknown[] = [];

              const idCol = mvCols.get('id');
              if (idCol && !idCol.hasDefault) {
                cols.push('id');
                vals.push(
                  idCol.dataType === 'uuid'
                    ? crypto.randomUUID()
                    : `media-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`
                );
              }

              const rawUploader = callerTg || (adminCaller ? SUPER_ADMIN_TELEGRAM_ID : '');
              const uploaderId = rawUploader ? toDigitsOrDefault(rawUploader) : '';
              const mvCandidates: Array<[string, unknown]> = [
                ['file_id', fileId],
                ['file_unique_id', fileUniqueId || null],
                ['kind', mediaKind],
                ['media_kind', mediaKind],
                ['media_type', mediaKind],
                ['mime_type', resolvedContentType],
                ['content_type', resolvedContentType],
                ['file_size', storedSize],
                ['size_bytes', storedSize],
                ['telegram_id', uploaderId || null],
                ['uploaded_by', uploaderId || null],
                ['uploader_telegram_id', uploaderId || null],
                ['channel_id', vault.channelId],
                ['chat_id', vault.channelId],
                ['message_id', messageId],
                ['created_at', new Date().toISOString()],
              ];

              for (const [col, val] of mvCandidates) {
                if (mvCols.has(col) && !cols.includes(col)) {
                  cols.push(col);
                  vals.push(val);
                }
              }

              if (cols.length > 0) {
                const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
                await sql.query(
                  `INSERT INTO media_vault (${cols.join(', ')})
                   VALUES (${placeholders})`,
                  vals
                );
              }
            }
          } catch (err) {
            console.error('[POST /api/store/upload-media media_vault]', getErrorMessage(err));
          }
        }

        const mediaUrl = `/api/media/${encodeURIComponent(fileId)}`;
        res.json({
          success: true,
          configured: true,
          url: mediaUrl,
          file_id: fileId,
          fileId,
        });
      } catch (err) {
        console.error('[POST /api/upload]', getErrorMessage(err));
        res.status(502).json({
          error: 'Telegram Media Vault bilan aloqa xatosi.',
        });
      }
  };

  app.post('/api/upload', rawUploadParser, handleUploadMedia);
  app.post('/api/store/upload-media', rawUploadParser, handleUploadMedia);

  app.get('/api/media/:fileId', async (req: Request, res: Response) => {
    const fileId = String(req.params.fileId || '').trim();
    if (!isTelegramFileId(fileId)) {
      res.status(400).json({ error: 'Noto‘g‘ri media identifikatori.' });
      return;
    }

    const botToken = (process.env.TG_VAULT_BOT_TOKEN || '').trim();
    if (!botToken) {
      res.status(503).json({ error: 'Media Vault sozlanmagan.' });
      return;
    }

    const resolveRemoteFilePath = async (): Promise<string | null> => {
      const cached = telegramFilePathCache.get(fileId);
      if (cached && cached.expiresAt > Date.now()) {
        return cached.filePath;
      }

      const infoRes = await fetch(
        `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(fileId)}`
      );
      if (!infoRes.ok) return null;

      const infoJson = (await infoRes.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: { file_path?: string };
      };
      const filePath = String(infoJson.result?.file_path || '').trim();
      if (
        !infoJson.ok ||
        !filePath ||
        filePath.startsWith('/') ||
        filePath.includes('..') ||
        !/^[a-zA-Z0-9_./-]+$/.test(filePath)
      ) {
        return null;
      }

      if (telegramFilePathCache.size > 5000) {
        telegramFilePathCache.clear();
      }
      telegramFilePathCache.set(fileId, {
        filePath,
        expiresAt: Date.now() + 15 * 60 * 1000,
      });
      return filePath;
    };

    try {
      let filePath = await resolveRemoteFilePath();
      if (!filePath) {
        res.status(404).json({ error: 'Media fayl topilmadi.' });
        return;
      }

      let fileRes = await fetch(
        `https://api.telegram.org/file/bot${botToken}/${filePath}`
      );
      if (!fileRes.ok) {
        telegramFilePathCache.delete(fileId);
        filePath = await resolveRemoteFilePath();
        if (!filePath) {
          res.status(404).json({ error: 'Media fayl topilmadi.' });
          return;
        }
        fileRes = await fetch(
          `https://api.telegram.org/file/bot${botToken}/${filePath}`
        );
      }

      if (!fileRes.ok) {
        res.status(404).json({ error: 'Media fayl yuklab olinmadi.' });
        return;
      }

      const binary = Buffer.from(await fileRes.arrayBuffer());
      const detectedMime = detectImageMimeFromBuffer(binary);
      const ext = (filePath.split('.').pop() || '').toLowerCase();
      const extMimeMap: Record<string, string> = {
        jpg: 'image/jpeg',
        jpeg: 'image/jpeg',
        png: 'image/png',
        webp: 'image/webp',
        gif: 'image/gif',
        avif: 'image/avif',
      };
      const upstreamMime = (fileRes.headers.get('content-type') || '')
        .split(';')[0]
        .trim()
        .toLowerCase();
      const safeMime =
        detectedMime ||
        (upstreamMime.startsWith('image/') && upstreamMime !== 'image/svg+xml'
          ? upstreamMime
          : extMimeMap[ext] || 'image/jpeg');

      res.setHeader('Content-Type', safeMime);
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      res.send(binary);
    } catch {
      res.status(502).json({ error: 'Media faylni olishda xatolik.' });
    }
  });

  app.get('/api/download/app/:id', async (req: Request, res: Response) => {
    const appId = String(req.params.id || '').trim();
    if (!appId) {
      res.status(400).json({ error: 'Ilova identifikatori kiritilmadi.' });
      return;
    }

    const sql = getSql();
    if (!sql) {
      res.status(503).json({ error: 'Ma’lumotlar bazasi ulanmagan.' });
      return;
    }

    try {
      await ensureTables(sql);
      const rows = (await sql.query(
        `SELECT id, action_url, app_url, android_url, windows_url, mac_url
         FROM store_apps
         WHERE id::text = $1
         LIMIT 1`,
        [appId]
      )) as Array<Record<string, unknown>>;

      const row = rows[0];
      if (!row) {
        res.status(404).json({ error: 'Ilova topilmadi.' });
        return;
      }

      const pickSafeHttpUrl = (raw: unknown): string => {
        const s = String(raw ?? '').trim();
        return /^https?:\/\/[^\s]+$/i.test(s) ? s : '';
      };

      const androidUrl = pickSafeHttpUrl(row.android_url);
      const windowsUrl = pickSafeHttpUrl(row.windows_url);
      const macUrl = pickSafeHttpUrl(row.mac_url);
      const defaultUrl =
        pickSafeHttpUrl(row.action_url) || pickSafeHttpUrl(row.app_url);

      const osOverride =
        typeof req.query.os === 'string'
          ? req.query.os.trim().toLowerCase()
          : '';
      const ua = String(req.headers['user-agent'] || '').toLowerCase();

      const detectedOs =
        osOverride === 'android' ||
        osOverride === 'windows' ||
        osOverride === 'mac' ||
        osOverride === 'macos' ||
        osOverride === 'web'
          ? osOverride === 'macos'
            ? 'mac'
            : osOverride
          : /android/i.test(ua)
          ? 'android'
          : /windows nt|win32|win64/i.test(ua)
          ? 'windows'
          : !/iphone|ipad|ipod/i.test(ua) && /macintosh|mac os x/i.test(ua)
          ? 'mac'
          : 'web';

      let targetUrl = '';
      if (detectedOs === 'android' && androidUrl) {
        targetUrl = androidUrl;
      } else if (detectedOs === 'windows' && windowsUrl) {
        targetUrl = windowsUrl;
      } else if (detectedOs === 'mac' && macUrl) {
        targetUrl = macUrl;
      } else if (defaultUrl) {
        targetUrl = defaultUrl;
      } else {
        targetUrl = androidUrl || windowsUrl || macUrl;
      }

      if (!targetUrl) {
        res.status(404).json({ error: 'Yuklab olish havolasi topilmadi.' });
        return;
      }

      res.redirect(302, targetUrl);
    } catch (err) {
      console.error('[GET /api/download/app/:id]', getErrorMessage(err));
      res.status(500).json({ error: 'Yuklab olish havolasiga yo‘naltirishda xatolik.' });
    }
  });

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
    const version = String(body?.version ?? '').trim();
    const storedIconValue =
      toStoredMediaValue(body?.iconUrl) || String(body?.iconUrl ?? '').trim();
    const storedScreenshots = toStoredScreenshotsList(
      body?.screenshots,
      body?.screenshotUrl || body?.previewUrl
    );
    const storedPreviewValue =
      toStoredMediaValue(body?.previewUrl) || storedScreenshots[0] || '';
    const actionUrl = String(body?.actionUrl ?? '').trim();
    const rawAndroidUrl = String(body?.androidUrl ?? '').trim();
    const rawWindowsUrl = String(body?.windowsUrl ?? '').trim();
    const rawMacUrl = String(body?.macUrl ?? '').trim();
    const features = Array.isArray(body?.features)
      ? body.features.map(String).filter((s) => s.trim().length > 0)
      : description
      ? [description]
      : tagline
      ? [tagline]
      : [];
    const requirements = String(body?.requirements ?? platform).trim();
    const authorName = String(body?.authorName ?? 'Developer').trim();
    const authorTelegram = String(body?.authorTelegram ?? '').trim();

    if (!title || !/^https?:\/\/[^\s]+$/i.test(actionUrl)) {
      res.status(400).json({
        error: 'Mahsulot nomi va to‘g‘ri https:// havolasini kiriting.',
      });
      return;
    }

    if (
      (rawAndroidUrl && !/^https?:\/\/[^\s]+$/i.test(rawAndroidUrl)) ||
      (rawWindowsUrl && !/^https?:\/\/[^\s]+$/i.test(rawWindowsUrl)) ||
      (rawMacUrl && !/^https?:\/\/[^\s]+$/i.test(rawMacUrl))
    ) {
      res.status(400).json({
        error: 'Platforma havolalari faqat to‘g‘ri http:// yoki https:// formatida bo‘lishi kerak.',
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

    const now = new Date().toISOString();
    const adminCaller = isSuperAdminRequest(req);
    const resolvedSource =
      adminCaller && body?.source === 'official' ? 'official' : 'community';
    const resolvedStatus =
      adminCaller && body?.status === 'approved' ? 'approved' : 'pending';
    const resolvedAuthorName =
      resolvedSource === 'official' ? 'Waney & Co' : authorName;
    const resolvedFeatured = adminCaller ? Boolean(body?.isFeatured) : false;

    const sql = getSql();
    if (!sql) {
      const id = `prod-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;
      res.json({
        dbConfigured: false,
        product: mapProductRow({
          id,
          title,
          tagline,
          description,
          category,
          platform,
          version,
          icon_url: storedIconValue,
          preview_url: storedPreviewValue,
          screenshots: storedScreenshots,
          action_url: actionUrl,
          app_url: actionUrl,
          android_url: rawAndroidUrl || null,
          windows_url: rawWindowsUrl || null,
          mac_url: rawMacUrl || null,
          features,
          requirements,
          is_featured: resolvedFeatured,
          is_spotlight: resolvedFeatured,
          downloads_count: 0,
          source: resolvedSource,
          author_name: resolvedAuthorName,
          author_telegram: authorTelegram,
          developer_telegram_id: developerTelegramId,
          status: resolvedStatus,
          created_at: now,
          updated_at: now,
        }),
      });
      return;
    }

    try {
      const meta = await ensureTables(sql);
      const rawEffectiveTg =
        developerTelegramId || (adminCaller ? SUPER_ADMIN_TELEGRAM_ID : '');
      const effectiveTgId = rawEffectiveTg
        ? toDigitsOrDefault(rawEffectiveTg)
        : '';

      if (!adminCaller) {
        if (!effectiveTgId) {
          res.status(403).json({ error: 'Developer tasdiqlanmagan.' });
          return;
        }
        const approved = await isApprovedDeveloper(sql, effectiveTgId);
        if (!approved) {
          res.status(403).json({
            error: 'Faqat tasdiqlangan developerlar mahsulot joylay oladi.',
          });
          return;
        }
      }

      // Auto-ensure user row exists in waney_users (ON CONFLICT DO NOTHING) before inserting app
      let resolvedDeveloperRowId: string | null = null;
      if (effectiveTgId) {
        const userCols = meta.waneyUsers;
        const existingUserRows = (await sql.query(
          `SELECT id FROM waney_users WHERE telegram_id::text = $1 LIMIT 1`,
          [effectiveTgId]
        )) as Array<Record<string, unknown>>;

        if (existingUserRows[0]?.id) {
          resolvedDeveloperRowId = String(existingUserRows[0].id);
        } else {
          const uCols: string[] = [];
          const uVals: unknown[] = [];
          const uIdCol = userCols.get('id');
          if (uIdCol && !uIdCol.hasDefault) {
            uCols.push('id');
            uVals.push(
              uIdCol.dataType === 'uuid'
                ? crypto.randomUUID()
                : toDigitsOrDefault(effectiveTgId)
            );
          }
          const isSuperAdminUser = effectiveTgId === SUPER_ADMIN_TELEGRAM_ID;
          const userCandidateMap: Record<string, unknown> = {
            telegram_id: toDigitsOrDefault(effectiveTgId),
            full_name: resolvedAuthorName || (isSuperAdminUser ? 'Waney & Co' : 'Developer'),
            studio_name: resolvedAuthorName || (isSuperAdminUser ? 'Waney & Co' : 'Developer'),
            telegram_username: authorTelegram || '',
            phone_number: '',
            bio: '',
            role: isSuperAdminUser ? 'super_admin' : 'developer',
            status: isSuperAdminUser ? 'approved' : 'pending',
            created_at: now,
            updated_at: now,
          };
          for (const [col, val] of Object.entries(userCandidateMap)) {
            if (userCols.has(col)) {
              uCols.push(col);
              uVals.push(val);
            }
          }
          const uPlaceholders = uCols.map((_, idx) => `$${idx + 1}`).join(', ');
          await sql.query(
            `INSERT INTO waney_users (${uCols.join(', ')})
             VALUES (${uPlaceholders})
             ON CONFLICT DO NOTHING`,
            uVals
          );
          const recheckRows = (await sql.query(
            `SELECT id FROM waney_users WHERE telegram_id::text = $1 LIMIT 1`,
            [effectiveTgId]
          )) as Array<Record<string, unknown>>;
          if (recheckRows[0]?.id) {
            resolvedDeveloperRowId = String(recheckRows[0].id);
          }
        }
      }

      const appCols = meta.storeApps;
      const appIdCol = appCols.get('id');
      const id =
        appIdCol?.dataType === 'uuid'
          ? crypto.randomUUID()
          : `prod-${Date.now()}-${crypto.randomBytes(3).toString('hex')}`;

      const formatArrayOrJsonParam = (
        colMeta: ColumnMeta | undefined,
        items: string[]
      ): { value: unknown; cast: string } => {
        if (!colMeta) {
          return { value: JSON.stringify(items), cast: '' };
        }
        if (colMeta.dataType === 'array') {
          const cast =
            colMeta.udtName === '_varchar' ? '::varchar[]' : '::text[]';
          return { value: items, cast };
        }
        if (colMeta.dataType === 'jsonb') {
          return { value: JSON.stringify(items), cast: '::jsonb' };
        }
        if (colMeta.dataType === 'json') {
          return { value: JSON.stringify(items), cast: '::json' };
        }
        return { value: JSON.stringify(items), cast: '' };
      };

      const screenshotsFormatted = formatArrayOrJsonParam(
        appCols.get('screenshots'),
        storedScreenshots
      );
      const featuresFormatted = formatArrayOrJsonParam(
        appCols.get('features'),
        features
      );

      const devIdCol = appCols.get('developer_id');
      const devTgCol = appCols.get('developer_telegram_id');
      const isValidUuid = (v: string | null) =>
        Boolean(
          v &&
            /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
              v
            )
        );
      const numericDeveloperId = toDigitsOrDefault(
        !isValidUuid(resolvedDeveloperRowId) && resolvedDeveloperRowId
          ? resolvedDeveloperRowId
          : effectiveTgId
      );
      const resolvedDevIdValue =
        devIdCol?.dataType === 'uuid'
          ? isValidUuid(resolvedDeveloperRowId)
            ? resolvedDeveloperRowId
            : null
          : numericDeveloperId;
      const resolvedDevTgValue =
        devTgCol && isNumericColumnType(devTgCol.dataType)
          ? toDigitsOrDefault(effectiveTgId)
          : effectiveTgId || SUPER_ADMIN_TELEGRAM_ID;

      const candidateMap: Array<[string, unknown, string]> = [
        ['id', id, ''],
        ['title', title, ''],
        ['tagline', tagline, ''],
        ['description', description, ''],
        ['category', category, ''],
        ['platform', platform, ''],
        ['version', version, ''],
        ['icon_url', storedIconValue, ''],
        ['icon_file_id', isTelegramFileId(storedIconValue) ? storedIconValue : null, ''],
        ['preview_url', storedPreviewValue, ''],
        ['screenshot_url', storedScreenshots[0] || storedPreviewValue || null, ''],
        ['screenshots', screenshotsFormatted.value, screenshotsFormatted.cast],
        ['action_url', actionUrl, ''],
        ['app_url', actionUrl, ''],
        ['android_url', rawAndroidUrl || null, ''],
        ['windows_url', rawWindowsUrl || null, ''],
        ['mac_url', rawMacUrl || null, ''],
        ['features', featuresFormatted.value, featuresFormatted.cast],
        ['requirements', requirements, ''],
        ['is_featured', resolvedFeatured, ''],
        ['is_spotlight', resolvedFeatured, ''],
        ['downloads_count', 0, ''],
        ['source', resolvedSource, ''],
        ['author_name', resolvedAuthorName, ''],
        ['author_telegram', authorTelegram, ''],
        ['developer_telegram_id', resolvedDevTgValue, ''],
        ['developer_id', resolvedDevIdValue, ''],
        ['status', resolvedStatus, ''],
        ['created_at', now, ''],
        ['updated_at', now, ''],
      ];

      const cols: string[] = [];
      const vals: unknown[] = [];
      const placeholders: string[] = [];
      for (const [col, val, cast] of candidateMap) {
        if (appCols.has(col)) {
          cols.push(col);
          vals.push(val);
          placeholders.push(`$${vals.length}${cast}`);
        }
      }

      const rows = (await sql.query(
        `INSERT INTO store_apps (${cols.join(', ')})
         VALUES (${placeholders.join(', ')})
         RETURNING ${STORE_APPS_SELECT_COLUMNS}`,
        vals
      )) as Array<Record<string, unknown>>;

      if (!rows[0]) {
        res.status(500).json({ error: 'Saqlashda xatolik: ma’lumot qaytmadi.' });
        return;
      }

      res.json({
        dbConfigured: true,
        product: mapProductRow(rows[0]),
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[POST /api/store/products]', msg);
      cachedSchemaPromise = null;
      res.status(500).json({ error: msg });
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
    const version = String(body?.version ?? '').trim();
    const storedIconValue =
      toStoredMediaValue(body?.iconUrl) || String(body?.iconUrl ?? '').trim();
    const storedScreenshots = toStoredScreenshotsList(
      body?.screenshots,
      body?.screenshotUrl || body?.previewUrl
    );
    const storedPreviewValue =
      toStoredMediaValue(body?.previewUrl) || storedScreenshots[0] || '';
    const actionUrl = String(body?.actionUrl ?? '').trim();
    const rawAndroidUrl = String(body?.androidUrl ?? '').trim();
    const rawWindowsUrl = String(body?.windowsUrl ?? '').trim();
    const rawMacUrl = String(body?.macUrl ?? '').trim();
    const features = Array.isArray(body?.features)
      ? body.features.map(String).filter((s) => s.trim().length > 0)
      : description
      ? [description]
      : tagline
      ? [tagline]
      : [];
    const requirements = String(body?.requirements ?? platform).trim();

    if (!title || !/^https?:\/\/[^\s]+$/i.test(actionUrl)) {
      res.status(400).json({
        error: 'Mahsulot nomi va to‘g‘ri https:// havolasini kiriting.',
      });
      return;
    }

    if (
      (rawAndroidUrl && !/^https?:\/\/[^\s]+$/i.test(rawAndroidUrl)) ||
      (rawWindowsUrl && !/^https?:\/\/[^\s]+$/i.test(rawWindowsUrl)) ||
      (rawMacUrl && !/^https?:\/\/[^\s]+$/i.test(rawMacUrl))
    ) {
      res.status(400).json({
        error: 'Platforma havolalari faqat to‘g‘ri http:// yoki https:// formatida bo‘lishi kerak.',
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

    const sql = getSql();
    const now = new Date().toISOString();
    if (!sql) {
      res.json({ dbConfigured: false, ok: true });
      return;
    }

    try {
      const meta = await ensureTables(sql);
      const existingRows = (await sql`
        SELECT id, developer_telegram_id, source, status, is_featured
        FROM store_apps
        WHERE id::text = ${id}
        LIMIT 1
      `) as Array<Record<string, unknown>>;

      const existing = existingRows[0];
      if (!existing) {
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
        const approved = await isApprovedDeveloper(sql, callerTg);
        if (!approved) {
          res.status(403).json({ error: 'Developer tasdiqlanmagan.' });
          return;
        }
      }

      const appCols = meta.storeApps;
      const screenshotsCol = appCols.get('screenshots');
      const featuresCol = appCols.get('features');
      const screenshotsParam =
        screenshotsCol?.dataType === 'array'
          ? storedScreenshots
          : JSON.stringify(storedScreenshots);
      const featuresParam =
        featuresCol?.dataType === 'array'
          ? features
          : JSON.stringify(features);

      const candidateUpdates: Record<string, unknown> = {
        title,
        tagline,
        description,
        category,
        platform,
        version,
        icon_url: storedIconValue,
        icon_file_id: isTelegramFileId(storedIconValue) ? storedIconValue : null,
        preview_url: storedPreviewValue,
        screenshot_url: storedScreenshots[0] || storedPreviewValue || null,
        screenshots: screenshotsParam,
        action_url: actionUrl,
        app_url: actionUrl,
        android_url: rawAndroidUrl || null,
        windows_url: rawWindowsUrl || null,
        mac_url: rawMacUrl || null,
        features: featuresParam,
        requirements,
        updated_at: now,
      };

      if (adminCaller) {
        if (body?.isFeatured !== undefined) {
          candidateUpdates.is_featured = Boolean(body.isFeatured);
          candidateUpdates.is_spotlight = Boolean(body.isFeatured);
        }
        if (
          body?.status === 'approved' ||
          body?.status === 'pending' ||
          body?.status === 'rejected'
        ) {
          candidateUpdates.status = body.status;
        }
      }

      const setClauses: string[] = [];
      const vals: unknown[] = [];
      let paramIdx = 1;

      for (const [col, val] of Object.entries(candidateUpdates)) {
        if (!appCols.has(col)) continue;
        const colMeta = appCols.get(col);
        const cast =
          colMeta?.dataType === 'array'
            ? colMeta.udtName === '_varchar'
              ? '::varchar[]'
              : '::text[]'
            : colMeta?.dataType === 'jsonb'
            ? '::jsonb'
            : colMeta?.dataType === 'json'
            ? '::json'
            : '';
        setClauses.push(`${col} = $${paramIdx}${cast}`);
        vals.push(val);
        paramIdx += 1;
      }

      vals.push(id);
      const rows = (await sql.query(
        `UPDATE store_apps
         SET ${setClauses.join(', ')}
         WHERE id::text = $${paramIdx}
         RETURNING ${STORE_APPS_SELECT_COLUMNS}`,
        vals
      )) as Array<Record<string, unknown>>;

      if (!rows[0]) {
        res.status(500).json({ error: 'Yangilashda xatolik: ma’lumot qaytmadi.' });
        return;
      }

      res.json({
        dbConfigured: true,
        product: mapProductRow(rows[0]),
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[PUT /api/store/products/:id]', msg);
      cachedSchemaPromise = null;
      res.status(500).json({ error: msg });
    }
  });

  app.delete('/api/store/products/:id', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req)) {
      res.status(403).json({ error: 'Noto‘g‘ri manba so‘rovi.' });
      return;
    }
    const id = String(req.params.id || '').trim();
    const callerTg = resolveCallerTelegramId(req);
    const sql = getSql();
    if (!sql) {
      res.json({ dbConfigured: false, ok: true });
      return;
    }

    try {
      await ensureTables(sql);
      if (!isSuperAdminRequest(req)) {
        const rows = (await sql`
          SELECT developer_telegram_id FROM store_apps
          WHERE id::text = ${id}
          LIMIT 1
        `) as Array<Record<string, unknown>>;
        const existing = rows[0];

        if (
          !existing ||
          !callerTg ||
          String(existing.developer_telegram_id || '') !== callerTg
        ) {
          res.status(403).json({ error: 'Ruxsat berilmagan.' });
          return;
        }
      }

      await sql`DELETE FROM store_apps WHERE id::text = ${id}`;
      res.json({ dbConfigured: true, ok: true });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[DELETE /api/store/products/:id]', msg);
      res.status(500).json({ error: 'O‘chirishda xatolik.' });
    }
  });

  app.get('/api/store/admin/pending', async (req: Request, res: Response) => {
    if (!isSuperAdminRequest(req)) {
      res.status(403).json({ error: 'Faqat Super Admin uchun ruxsat.' });
      return;
    }
    const sql = getSql();
    if (!sql) {
      res.json({
        dbConfigured: false,
        pendingDevelopers: [],
        pendingProducts: [],
      });
      return;
    }

    try {
      await ensureTables(sql);
      const [devs, prods] = await Promise.all([
        sql.query(
          `SELECT ${WANEY_USERS_SELECT_COLUMNS}
           FROM waney_users
           WHERE status = 'pending'
             AND COALESCE(role, '') NOT IN ('draft_phone', 'draft_skills')
           ORDER BY created_at DESC`
        ),
        sql.query(
          `SELECT ${STORE_APPS_SELECT_COLUMNS}
           FROM store_apps
           WHERE status = 'pending'
           ORDER BY created_at DESC`
        ),
      ]);

      res.json({
        dbConfigured: true,
        pendingDevelopers: (devs as Array<Record<string, unknown>>).map((row) =>
          mapDeveloperRow(row)
        ),
        pendingProducts: (prods as Array<Record<string, unknown>>).map((row) =>
          mapProductRow(row)
        ),
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[GET /api/store/admin/pending]', msg);
      res.status(500).json({
        error: 'Moderatsiya ma’lumotlarini olishda xatolik.',
      });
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

      const sql = getSql();
      if (!sql) {
        res.json({ dbConfigured: false, ok: true });
        return;
      }

      try {
        await ensureTables(sql);
        const now = new Date().toISOString();
        const nextRole = status === 'approved' ? 'developer' : 'rejected';
        const rows = (await sql.query(
          `UPDATE waney_users
           SET status = $1, role = $2, updated_at = $3
           WHERE telegram_id::text = $4
           RETURNING ${WANEY_USERS_SELECT_COLUMNS}`,
          [status, nextRole, now, telegramId]
        )) as Array<Record<string, unknown>>;

        res.json({
          dbConfigured: true,
          developer: rows[0] ? mapDeveloperRow(rows[0]) : null,
        });
      } catch (err) {
        const msg = getErrorMessage(err);
        console.error('[POST /api/store/admin/moderate-developer]', msg);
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

      const sql = getSql();
      if (!sql) {
        res.json({ dbConfigured: false, ok: true });
        return;
      }

      try {
        await ensureTables(sql);
        const now = new Date().toISOString();
        const rows = (await sql.query(
          `UPDATE store_apps
           SET status = $1, updated_at = $2
           WHERE id::text = $3
           RETURNING ${STORE_APPS_SELECT_COLUMNS}`,
          [status, now, productId]
        )) as Array<Record<string, unknown>>;

        res.json({
          dbConfigured: true,
          product: rows[0] ? mapProductRow(rows[0]) : null,
        });
      } catch (err) {
        const msg = getErrorMessage(err);
        console.error('[POST /api/store/admin/moderate-product]', msg);
        res.status(500).json({ error: 'Mahsulot statusini yangilashda xatolik.' });
      }
    }
  );

  let memoryStoreLinks = {
    androidApkUrl: '',
    windowsInstallerUrl: '',
    macosInstallerUrl: '',
  };

  const sanitizeOptionalInstallerUrl = (raw: unknown): string => {
    const val = String(raw ?? '').trim();
    if (!val) return '';
    return /^https?:\/\/[^\s]+$/i.test(val) ? val : '';
  };

  app.get('/api/store/app-links', async (_req: Request, res: Response) => {
    const sql = getSql();
    if (!sql) {
      res.json({ dbConfigured: false, links: memoryStoreLinks });
      return;
    }
    try {
      await ensureTables(sql);
      const rows = (await sql`
        SELECT value FROM store_settings
        WHERE key = 'store_app_download_links'
        LIMIT 1
      `) as Array<Record<string, unknown>>;

      const rawVal = (rows[0]?.value as Record<string, unknown> | undefined) ?? {};
      const links = {
        androidApkUrl: sanitizeOptionalInstallerUrl(rawVal.androidApkUrl),
        windowsInstallerUrl: sanitizeOptionalInstallerUrl(
          rawVal.windowsInstallerUrl
        ),
        macosInstallerUrl: sanitizeOptionalInstallerUrl(rawVal.macosInstallerUrl),
      };
      memoryStoreLinks = links;
      res.json({ dbConfigured: true, links });
    } catch (err) {
      console.error('[GET /api/store/app-links]', getErrorMessage(err));
      res.json({ dbConfigured: false, links: memoryStoreLinks });
    }
  });

  app.put('/api/store/app-links', async (req: Request, res: Response) => {
    if (!verifySameOrigin(req) || !isSuperAdminRequest(req)) {
      res.status(403).json({ error: 'Faqat Super Admin uchun ruxsat.' });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const rawAndroid = String(body?.androidApkUrl ?? '').trim();
    const rawWindows = String(body?.windowsInstallerUrl ?? '').trim();
    const rawMacos = String(body?.macosInstallerUrl ?? '').trim();

    if (
      (rawAndroid && !/^https?:\/\/[^\s]+$/i.test(rawAndroid)) ||
      (rawWindows && !/^https?:\/\/[^\s]+$/i.test(rawWindows)) ||
      (rawMacos && !/^https?:\/\/[^\s]+$/i.test(rawMacos))
    ) {
      res.status(400).json({
        error: 'To‘g‘ri https:// yuklab olish havolasini kiriting.',
      });
      return;
    }

    const nextLinks = {
      androidApkUrl: rawAndroid,
      windowsInstallerUrl: rawWindows,
      macosInstallerUrl: rawMacos,
    };
    memoryStoreLinks = nextLinks;

    const sql = getSql();
    if (!sql) {
      res.json({ dbConfigured: false, links: nextLinks });
      return;
    }

    try {
      await ensureTables(sql);
      const now = new Date().toISOString();
      await sql.query(
        `INSERT INTO store_settings (key, value, updated_at)
         VALUES ($1, $2::jsonb, $3)
         ON CONFLICT (key) DO UPDATE SET value = $2::jsonb, updated_at = $3`,
        ['store_app_download_links', JSON.stringify(nextLinks), now]
      );
      res.json({ dbConfigured: true, links: nextLinks });
    } catch (err) {
      const msg = getErrorMessage(err);
      console.error('[PUT /api/store/app-links]', msg);
      res.status(500).json({ error: msg });
    }
  });

  // =========================================================================
  // 24/7 Telegram Developers Application Bot Webhook ("Powered by Waney & Co")
  // =========================================================================
  const STORE_PUBLIC_URL = 'https://waneyco-store.vercel.app';

  async function callDevsBotApi<T = Record<string, unknown>>(
    botToken: string,
    method: string,
    payload: Record<string, unknown>
  ): Promise<{ ok: boolean; result?: T; description?: string }> {
    try {
      const response = await fetch(
        `https://api.telegram.org/bot${botToken}/${method}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        result?: T;
        description?: string;
      };
      return {
        ok: Boolean(response.ok && data.ok),
        result: data.result,
        description: data.description,
      };
    } catch (err) {
      return { ok: false, description: getErrorMessage(err) };
    }
  }

  function escapeTelegramHtml(raw: unknown): string {
    return String(raw ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  async function upsertBotUserFields(
    sql: SqlClient,
    meta: SchemaMeta,
    telegramId: string,
    fields: Record<string, unknown>
  ): Promise<Record<string, unknown> | null> {
    const userCols = meta.waneyUsers;
    const now = new Date().toISOString();
    const safeTgId = toDigitsOrDefault(telegramId, '');
    if (!safeTgId) return null;

    const existing = (await sql.query(
      `SELECT ${WANEY_USERS_SELECT_COLUMNS}
       FROM waney_users
       WHERE telegram_id::text = $1
       LIMIT 1`,
      [safeTgId]
    )) as Array<Record<string, unknown>>;

    if (existing[0]) {
      const setClauses: string[] = [];
      const vals: unknown[] = [];
      const updates: Record<string, unknown> = { ...fields, updated_at: now };
      for (const [col, val] of Object.entries(updates)) {
        if (userCols.has(col)) {
          vals.push(val);
          setClauses.push(`${col} = $${vals.length}`);
        }
      }
      if (setClauses.length === 0) return existing[0];
      vals.push(safeTgId);
      const updated = (await sql.query(
        `UPDATE waney_users
         SET ${setClauses.join(', ')}
         WHERE telegram_id::text = $${vals.length}
         RETURNING ${WANEY_USERS_SELECT_COLUMNS}`,
        vals
      )) as Array<Record<string, unknown>>;
      return updated[0] ?? existing[0];
    }

    const cols: string[] = [];
    const vals: unknown[] = [];
    const uIdCol = userCols.get('id');
    if (uIdCol && !uIdCol.hasDefault) {
      cols.push('id');
      vals.push(
        uIdCol.dataType === 'uuid' ? crypto.randomUUID() : safeTgId
      );
    }

    const defaultsAndFields: Record<string, unknown> = {
      telegram_id: safeTgId,
      full_name: '',
      studio_name: '',
      telegram_username: '',
      phone_number: '',
      bio: '',
      role: 'draft_phone',
      status: 'pending',
      lang: 'uz',
      rules_accepted: false,
      created_at: now,
      updated_at: now,
      ...fields,
    };

    for (const [col, val] of Object.entries(defaultsAndFields)) {
      if (userCols.has(col) && !cols.includes(col)) {
        cols.push(col);
        vals.push(val);
      }
    }

    const placeholders = cols.map((_, idx) => `$${idx + 1}`).join(', ');
    const inserted = (await sql.query(
      `INSERT INTO waney_users (${cols.join(', ')})
       VALUES (${placeholders})
       ON CONFLICT DO NOTHING
       RETURNING ${WANEY_USERS_SELECT_COLUMNS}`,
      vals
    )) as Array<Record<string, unknown>>;

    if (inserted[0]) return inserted[0];

    const recheck = (await sql.query(
      `SELECT ${WANEY_USERS_SELECT_COLUMNS}
       FROM waney_users
       WHERE telegram_id::text = $1
       LIMIT 1`,
      [safeTgId]
    )) as Array<Record<string, unknown>>;
    return recheck[0] ?? null;
  }

  type BotLang = 'uz' | 'ru' | 'en';

  function normalizeBotLang(raw: unknown): BotLang {
    if (raw === 'ru') return 'ru';
    if (raw === 'en') return 'en';
    return 'uz';
  }

  const OFFICIAL_RULES_TEXT: Record<BotLang, string> = {
    uz: "📜 WANEY & CO DEVELOPERS — RASMIY QOIDALAR VA SHARTLAR\n\n⚠️ DIQQAT! Ushbu qoidalarni diqqat bilan o‘qib chiqing. Keyinchalik biron-bir muammo chiqmasligi yoki akkauntingiz (Developer ID) bloklanmasligi (BAN) uchun quyidagi shartlarga qat’iy amal qilishingiz shart:\n\n1️⃣ QAT’IYAN TAQIQLANGAN LOYIHALAR (Darhol BAN):\n• Firibgarlik (scam, phishing), yolg‘on pul va’da qiluvchi sahifalar yoki foydalanuvchilarning Telegram/bank ma’lumotlarini o‘g‘irlovchi havolalar.\n• Viruslar, zararli fayllar (.exe/.apk ichidagi troyanlar) va foydalanuvchi qurilmasiga zarar yetkazuvchi kodlar.\n• Boshqa dasturchilarning ilovasini o‘g‘irlab, o‘zining nomidan joylash (plagiat).\n• Qonunchilikka zid, noqonuniy, ekstremistik yoki 18+ kontentlar.\n\n2️⃣ SIFAT VA ISHLASH TALABLARI:\n• Yuklanayotgan har bir veb-ilova (PWA), o‘yin yoki Telegram bot 100% ishchi holatda bo‘lishi kerak (bo‘sh sahifa yoki ishlamaydigan havola qabul qilinmaydi).\n• Ilova ikonkasi tiniq bo‘lishi, tavsifi esa ilovaning haqiqiy vazifasiga mos kelishi shart.\n• Har bir yangi ilova avval Waney & Co ma’muriyati tekshiruvidan (moderatsiyadan) o‘tadi.\n\n3️⃣ JAVOBGARLIK VA XAVFSIZLIK:\n• Siz joylagan ilova yoki botning mazmuni, xavfsizligi va foydalanuvchilar bilan bog‘liq holatlari uchun muallif (siz) shaxsan javobgarsiz.\n• Agar ilovangiz ustidan shikoyat tushsa yoki qoida buzilishi aniqlansa, ogohlantirishsiz o‘chiriladi va Developer ID abadiy bloklanadi.\n\n✅ Pastdagi tugmani bosish orqali siz yuqoridagi barcha shartlarni to‘liq qabul qilasiz.\n\nPowered by Waney & Co",
    ru: "📜 WANEY & CO DEVELOPERS — ОФИЦИАЛЬНЫЕ ПРАВИЛА И УСЛОВИЯ\n\n⚠️ ВНИМАНИЕ! Внимательно ознакомьтесь с правилами, чтобы избежать проблем и пожизненной блокировки (БАН) вашего аккаунта (Developer ID):\n\n1️⃣ СТРОГО ЗАПРЕЩЕНО (Мгновенный БАН):\n• Мошенничество (scam, phishing), ложные обещания заработка или кража данных Telegram/банковских карт пользователей.\n• Вирусы, вредоносные файлы (трояны в .exe/.apk) и опасный код.\n• Плагиат — публикация чужих приложений и ботов под своим именем.\n• Незаконный, экстремистский или 18+ контент.\n\n2️⃣ ТРЕБОВАНИЯ К КАЧЕСТВУ:\n• Каждое веб-приложение (PWA), игра или Telegram-бот должны быть на 100% рабочими (пустые страницы и нерабочие ссылки отклоняются).\n• Иконка должна быть чёткой, а описание — соответствовать реальному функционалу.\n• Все приложения проходят обязательную модерацию команды Waney & Co.\n\n3️⃣ ОТВЕТСТВЕННОСТЬ И БЕЗОПАСНОСТЬ:\n• Автор (вы) несёте личную ответственность за содержимое, безопасность и работу вашего приложения или бота.\n• При поступлении жалоб или нарушении правил приложение удаляется без предупреждения, а Developer ID блокируется навсегда.\n\n✅ Нажимая кнопку ниже, вы полностью принимаете все условия.\n\nPowered by Waney & Co",
    en: "📜 WANEY & CO DEVELOPERS — OFFICIAL RULES & TERMS\n\n⚠️ ATTENTION! Please read these rules carefully to avoid any issues or permanent account suspension (BAN) of your Developer ID:\n\n1️⃣ STRICTLY PROHIBITED (Instant BAN):\n• Scam, phishing, fake money schemes, or links that steal user Telegram or banking data.\n• Viruses, malware (trojans inside .exe/.apk), or harmful code.\n• Plagiarism — uploading someone else's app or bot as your own.\n• Illegal, extremist, or 18+ content.\n\n2️⃣ QUALITY & FUNCTIONALITY STANDARDS:\n• Every Web App (PWA), game, or Telegram bot must be 100% functional (blank pages or broken links are rejected).\n• App icons must be clear and descriptions must accurately reflect the product.\n• All submissions undergo mandatory moderation by Waney & Co.\n\n3️⃣ RESPONSIBILITY & SECURITY:\n• You (the author) are personally responsible for the content, security, and operation of your app or bot.\n• If complaints are received or rules are violated, the app will be removed without notice and your Developer ID will be permanently banned.\n\n✅ By clicking the button below, you fully agree to all terms and conditions.\n\nPowered by Waney & Co",
  };

  const BOT_COPY: Record<
    BotLang,
    {
      langName: string;
      langSavedNotice: string;
      step1Greeting: (nameHtml: string) => string;
      sharePhoneButton: string;
      ownPhoneOnly: string;
      step2SkillsPrompt: (phoneHtml: string) => string;
      step1Reminder: string;
      step2ValidationError: string;
      acceptRulesButton: string;
      rulesConfirmedCallback: string;
      rulesAcceptedUnderReviewFooter: string;
      rulesAcceptedApprovedFooter: string;
      pendingReviewNotice: string;
      approvedGreeting: (nameHtml: string) => string;
      approvedNotify: string;
      rejectedNotify: string;
      openStoreButton: string;
      sendStartPrompt: string;
      onlyOwnRulesError: string;
    }
  > = {
    uz: {
      langName: "🇺🇿 O'zbekcha",
      langSavedNotice: "✅ Til tanlandi: <b>O'zbekcha</b>",
      step1Greeting: (nameHtml) =>
        [
          `Assalomu alaykum, <b>${nameHtml}</b>!`,
          '',
          '<b>Waney &amp; Co Developers Portal</b> ga xush kelibsiz.',
          'Bu yerda siz Waney &amp; Co Store platformasiga bepul ilova, o‘yin, sayt va Telegram botlarni joylash uchun dasturchi sifatida ro‘yxatdan o‘tishingiz mumkin.',
          '',
          '<b>1-qadam (1/3):</b> Davom etish uchun pastdagi tugma orqali telefon raqamingizni ulashing.',
          '',
          '<i>Powered by Waney &amp; Co</i>',
        ].join('\n'),
      sharePhoneButton: '📱 Telefon raqamni ulashish',
      ownPhoneOnly: 'Iltimos, faqat o‘zingizning telefon raqamingizni ulashing.',
      step2SkillsPrompt: (phoneHtml) =>
        [
          `✅ Telefon raqamingiz qabul qilindi: <code>${phoneHtml}</code>`,
          '',
          '<b>2-qadam (2/3):</b> Endi o‘z yo‘nalishingiz (Frontend, Backend, Mobile, Design, AI va h.k.) hamda portfolio / GitHub / loyiha havolalaringizni bitta xabarda yuboring.',
          '',
          '<i>Masalan: Fullstack (React, Node.js, PostgreSQL). GitHub: https://github.com/username</i>',
        ].join('\n'),
      step1Reminder:
        'Iltimos, avval pastdagi «📱 Telefon raqamni ulashish» tugmasi orqali telefon raqamingizni yuboring.',
      step2ValidationError:
        'Iltimos, ko‘nikmalaringiz (stack) va loyiha / portfolio havolalaringizni oddiy matn ko‘rinishida batafsil yuboring.',
      acceptRulesButton: '✅ Qoidalarni o‘qidim va roziman',
      rulesConfirmedCallback: '✅ Qoidalar qabul qilindi!',
      rulesAcceptedUnderReviewFooter:
        '✅ Siz qoidalarni qabul qildingiz!\n⏳ Arizangiz Super Admin tomonidan ko‘rib chiqilmoqda. Tasdiqlangach sizga darhol xabar beramiz.',
      rulesAcceptedApprovedFooter:
        '✅ Siz qoidalarni qabul qildingiz va arizangiz allaqachon tasdiqlangan! Do‘konni ochib mahsulotlaringizni joylashingiz mumkin.',
      pendingReviewNotice:
        '⏳ Sizning arizangiz ko‘rib chiqilmoqda. Tasdiqlangach sizga xabar beramiz.\n\nPowered by Waney & Co',
      approvedGreeting: (nameHtml) =>
        [
          `Assalomu alaykum, <b>${nameHtml}</b>!`,
          '',
          'Siz allaqachon <b>Waney &amp; Co Store</b>’ning tasdiqlangan dasturchisisiz. ✅',
          'Ilova va botlaringizni joylash uchun do‘konning <b>Profil</b> bo‘limiga o‘ting.',
          '',
          '<i>Powered by Waney &amp; Co</i>',
        ].join('\n'),
      approvedNotify: [
        '🎉 <b>Tabriklaymiz! Arizangiz tasdiqlandi!</b>',
        '',
        'Siz endi <b>Waney &amp; Co Store</b> platformasining rasmiy tasdiqlangan dasturchisisiz.',
        'Quyidagi tugma orqali do‘konni ochib, <b>Profil</b> bo‘limidan ilova, o‘yin, sayt yoki Telegram botlaringizni bepul joylashingiz mumkin.',
        '',
        '<i>Powered by Waney &amp; Co</i>',
      ].join('\n'),
      rejectedNotify: [
        'Hurmatli dasturchi,',
        '',
        'Afsuski, sizning Waney &amp; Co Developers arizangiz hozircha tasdiqlanmadi.',
        'Loyihalaringiz va portfolio havolalaringizni boyitib, istalgan vaqtda /start buyrug‘i orqali qaytadan ariza topshirishingiz mumkin.',
        '',
        '<i>Powered by Waney &amp; Co</i>',
      ].join('\n'),
      openStoreButton: '🚀 Waney & Co Store’ni ochish',
      sendStartPrompt: 'Ariza topshirishni boshlash uchun /start buyrug‘ini yuboring.',
      onlyOwnRulesError: 'Faqat o‘zingizning arizangiz qoidalarini tasdiqlashingiz mumkin.',
    },
    ru: {
      langName: '🇷🇺 Русский',
      langSavedNotice: '✅ Язык выбран: <b>Русский</b>',
      step1Greeting: (nameHtml) =>
        [
          `Здравствуйте, <b>${nameHtml}</b>!`,
          '',
          'Добро пожаловать в <b>Waney &amp; Co Developers Portal</b>.',
          'Здесь вы можете зарегистрироваться как разработчик, чтобы бесплатно публиковать приложения, игры, сайты и Telegram-ботов в Waney &amp; Co Store.',
          '',
          '<b>Шаг 1 (1/3):</b> Чтобы продолжить, поделитесь своим номером телефона с помощью кнопки ниже.',
          '',
          '<i>Powered by Waney &amp; Co</i>',
        ].join('\n'),
      sharePhoneButton: '📱 Поделиться номером телефона',
      ownPhoneOnly: 'Пожалуйста, отправьте только свой собственный номер телефона.',
      step2SkillsPrompt: (phoneHtml) =>
        [
          `✅ Ваш номер телефона принят: <code>${phoneHtml}</code>`,
          '',
          '<b>Шаг 2 (2/3):</b> Теперь отправьте одним сообщением ваш стек/навыки (Frontend, Backend, Mobile, Design, AI и т.д.) и ссылки на портфолио / GitHub / проекты.',
          '',
          '<i>Например: Fullstack (React, Node.js, PostgreSQL). GitHub: https://github.com/username</i>',
        ].join('\n'),
      step1Reminder:
        'Пожалуйста, сначала отправьте ваш номер телефона с помощью кнопки «📱 Поделиться номером телефона» ниже.',
      step2ValidationError:
        'Пожалуйста, опишите ваш стек и добавьте ссылки на портфолио/проекты обычным текстовым сообщением.',
      acceptRulesButton: '✅ Я прочитал(а) правила и согласен(на)',
      rulesConfirmedCallback: '✅ Правила приняты!',
      rulesAcceptedUnderReviewFooter:
        '✅ Вы приняли официальные правила!\n⏳ Ваша заявка отправлена Супер-админу и находится на рассмотрении. Мы сразу сообщим вам после проверки.',
      rulesAcceptedApprovedFooter:
        '✅ Вы приняли правила, и ваша заявка уже одобрена! Вы можете открыть магазин и публиковать свои продукты.',
      pendingReviewNotice:
        '⏳ Ваша заявка находится на рассмотрении. Мы сообщим вам сразу после проверки.\n\nPowered by Waney & Co',
      approvedGreeting: (nameHtml) =>
        [
          `Здравствуйте, <b>${nameHtml}</b>!`,
          '',
          'Вы уже являетесь официальным разработчиком <b>Waney &amp; Co Store</b>. ✅',
          'Перейдите в раздел <b>Профиль</b> в магазине, чтобы публиковать приложения и ботов.',
          '',
          '<i>Powered by Waney &amp; Co</i>',
        ].join('\n'),
      approvedNotify: [
        '🎉 <b>Поздравляем! Ваша заявка одобрена!</b>',
        '',
        'Теперь вы официальный разработчик платформы <b>Waney &amp; Co Store</b>.',
        'Нажмите на кнопку ниже, чтобы открыть магазин и бесплатно публиковать приложения, игры, сайты и Telegram-ботов в разделе <b>Профиль</b>.',
        '',
        '<i>Powered by Waney &amp; Co</i>',
      ].join('\n'),
      rejectedNotify: [
        'Уважаемый разработчик,',
        '',
        'К сожалению, ваша заявка в Waney &amp; Co Developers пока не одобрена.',
        'Вы можете дополнить портфолио и проекты, а затем подать заявку повторно в любое время через команду /start.',
        '',
        '<i>Powered by Waney &amp; Co</i>',
      ].join('\n'),
      openStoreButton: '🚀 Открыть Waney & Co Store',
      sendStartPrompt: 'Чтобы начать подачу заявки, отправьте команду /start.',
      onlyOwnRulesError: 'Вы можете подтвердить правила только для своей заявки.',
    },
    en: {
      langName: '🇬🇧 English',
      langSavedNotice: '✅ Language selected: <b>English</b>',
      step1Greeting: (nameHtml) =>
        [
          `Hello, <b>${nameHtml}</b>!`,
          '',
          'Welcome to the <b>Waney &amp; Co Developers Portal</b>.',
          'Register here as a verified developer to publish apps, games, websites, and Telegram bots for free on Waney &amp; Co Store.',
          '',
          '<b>Step 1 (1/3):</b> To get started, please share your phone number using the button below.',
          '',
          '<i>Powered by Waney &amp; Co</i>',
        ].join('\n'),
      sharePhoneButton: '📱 Share Phone Number',
      ownPhoneOnly: 'Please share your own phone number only.',
      step2SkillsPrompt: (phoneHtml) =>
        [
          `✅ Phone number verified: <code>${phoneHtml}</code>`,
          '',
          '<b>Step 2 (2/3):</b> Now send your developer stack/skills (Frontend, Backend, Mobile, Design, AI, etc.) along with your portfolio / GitHub / project links in a single message.',
          '',
          '<i>Example: Fullstack (React, Node.js, PostgreSQL). GitHub: https://github.com/username</i>',
        ].join('\n'),
      step1Reminder:
        'Please share your phone number first using the «📱 Share Phone Number» button below.',
      step2ValidationError:
        'Please provide more details about your stack/skills and portfolio or project links as plain text.',
      acceptRulesButton: '✅ I have read and agree to the rules',
      rulesConfirmedCallback: '✅ Rules accepted!',
      rulesAcceptedUnderReviewFooter:
        '✅ You have accepted the official rules!\n⏳ Your application is now under review by the Super Admin. We will notify you as soon as a decision is made.',
      rulesAcceptedApprovedFooter:
        '✅ Rules accepted — and your developer account is already approved! You can open the store and publish your products.',
      pendingReviewNotice:
        '⏳ Your application is currently under review. We will notify you once approved.\n\nPowered by Waney & Co',
      approvedGreeting: (nameHtml) =>
        [
          `Hello, <b>${nameHtml}</b>!`,
          '',
          'You are already a verified developer on <b>Waney &amp; Co Store</b>. ✅',
          'Open the <b>Profile</b> tab in the store to publish your apps and bots.',
          '',
          '<i>Powered by Waney &amp; Co</i>',
        ].join('\n'),
      approvedNotify: [
        '🎉 <b>Congratulations! Your application has been approved!</b>',
        '',
        'You are now an official verified developer on <b>Waney &amp; Co Store</b>.',
        'Click the button below to open the store and publish your apps, games, websites, or Telegram bots for free from your <b>Profile</b>.',
        '',
        '<i>Powered by Waney &amp; Co</i>',
      ].join('\n'),
      rejectedNotify: [
        'Dear Developer,',
        '',
        'Unfortunately, your Waney &amp; Co Developers application was not approved at this time.',
        'Feel free to strengthen your portfolio and project links and reapply anytime via /start.',
        '',
        '<i>Powered by Waney &amp; Co</i>',
      ].join('\n'),
      openStoreButton: '🚀 Open Waney & Co Store',
      sendStartPrompt: 'Send /start to begin your developer application.',
      onlyOwnRulesError: 'You can only accept rules for your own application.',
    },
  };

  async function sendLanguageSelectionMessage(
    botToken: string,
    chatId: string | number
  ): Promise<void> {
    await callDevsBotApi(botToken, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: [
        '🌐 <b>Waney &amp; Co Developers Portal</b>',
        '',
        '🇺🇿 Iltimos, muloqot tilini tanlang:',
        '🇷🇺 Пожалуйста, выберите язык общения:',
        '🇬🇧 Please choose your preferred language:',
        '',
        '<i>Powered by Waney &amp; Co</i>',
      ].join('\n'),
      reply_markup: {
        inline_keyboard: [
          [{ text: "🇺🇿 O'zbekcha", callback_data: 'set_lang_uz' }],
          [{ text: '🇷🇺 Русский', callback_data: 'set_lang_ru' }],
          [{ text: '🇬🇧 English', callback_data: 'set_lang_en' }],
        ],
      },
    });
  }

  async function sendStep1PhonePrompt(
    botToken: string,
    chatId: string | number,
    lang: BotLang,
    fullName: string
  ): Promise<void> {
    const copy = BOT_COPY[lang];
    await callDevsBotApi(botToken, 'sendMessage', {
      chat_id: chatId,
      parse_mode: 'HTML',
      text: copy.step1Greeting(escapeTelegramHtml(fullName)),
      reply_markup: {
        keyboard: [
          [
            {
              text: copy.sharePhoneButton,
              request_contact: true,
            },
          ],
        ],
        resize_keyboard: true,
        one_time_keyboard: true,
      },
    });
  }

  async function sendStep3RulesMessage(
    botToken: string,
    chatId: string | number,
    lang: BotLang,
    tgId: string
  ): Promise<void> {
    const copy = BOT_COPY[lang];
    await callDevsBotApi(botToken, 'sendMessage', {
      chat_id: chatId,
      text: OFFICIAL_RULES_TEXT[lang],
      reply_markup: {
        inline_keyboard: [
          [
            {
              text: copy.acceptRulesButton,
              callback_data: `accept_rules_${tgId}`,
            },
          ],
        ],
      },
    });
  }

  app.get('/api/devs-bot/set-webhook', async (req: Request, res: Response) => {
    const botToken = (process.env.DEVS_BOT_TOKEN || '').trim();
    if (!botToken) {
      res.status(503).json({
        ok: false,
        error: 'DEVS_BOT_TOKEN muhit o‘zgaruvchisi sozlanmagan.',
      });
      return;
    }

    const queryUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    const forwardedHost = (req.get('x-forwarded-host') || req.get('host') || '')
      .split(',')[0]
      .trim();
    const isLocalHost =
      !forwardedHost ||
      forwardedHost.startsWith('localhost') ||
      forwardedHost.startsWith('127.0.0.1') ||
      forwardedHost.startsWith('0.0.0.0');

    const vercelUrl = (
      process.env.VERCEL_PROJECT_PRODUCTION_URL ||
      process.env.VERCEL_URL ||
      ''
    ).trim();

    let baseUrl = '';
    if (queryUrl && /^https:\/\/[^\s]+$/i.test(queryUrl)) {
      baseUrl = queryUrl.replace(/\/+$/, '');
    } else if (!isLocalHost) {
      baseUrl = `https://${forwardedHost}`;
    } else if (vercelUrl) {
      baseUrl = vercelUrl.startsWith('http')
        ? vercelUrl.replace(/\/+$/, '')
        : `https://${vercelUrl.replace(/\/+$/, '')}`;
    } else if (process.env.APP_URL && /^https:\/\//i.test(process.env.APP_URL)) {
      baseUrl = process.env.APP_URL.trim().replace(/\/+$/, '');
    } else {
      baseUrl = STORE_PUBLIC_URL;
    }

    const webhookUrl = baseUrl.endsWith('/api/devs-bot/webhook')
      ? baseUrl
      : `${baseUrl}/api/devs-bot/webhook`;

    const secretToken = (process.env.DEVS_BOT_WEBHOOK_SECRET || '').trim();
    const payload: Record<string, unknown> = {
      url: webhookUrl,
      allowed_updates: ['message', 'callback_query'],
      drop_pending_updates: false,
    };
    if (secretToken) {
      payload.secret_token = secretToken;
    }

    const tgResponse = await callDevsBotApi(botToken, 'setWebhook', payload);
    res.status(tgResponse.ok ? 200 : 502).json({
      ...tgResponse,
      webhookUrl,
    });
  });

  app.post('/api/devs-bot/webhook', async (req: Request, res: Response) => {
    const botToken = (process.env.DEVS_BOT_TOKEN || '').trim();
    if (!botToken) {
      res.status(503).json({
        ok: false,
        error: 'DEVS_BOT_TOKEN is not configured.',
      });
      return;
    }

    const configuredSecret = (process.env.DEVS_BOT_WEBHOOK_SECRET || '').trim();
    if (configuredSecret) {
      const providedSecret = (
        req.get('x-telegram-bot-api-secret-token') || ''
      ).trim();
      if (providedSecret !== configuredSecret) {
        res.status(401).json({ ok: false, error: 'Unauthorized webhook secret.' });
        return;
      }
    }

    const sql = getSql();
    if (!sql) {
      res.status(503).json({ ok: false, error: 'DATABASE_URL is not configured.' });
      return;
    }

    const update = req.body as {
      callback_query?: {
        id?: string;
        from?: {
          id?: number | string;
          first_name?: string;
          last_name?: string;
          username?: string;
        };
        data?: string;
        message?: {
          message_id?: number;
          text?: string;
          chat?: { id?: number | string };
        };
      };
      message?: {
        chat?: { id?: number | string; type?: string };
        from?: {
          id?: number | string;
          first_name?: string;
          last_name?: string;
          username?: string;
        };
        text?: string;
        contact?: {
          phone_number?: string;
          user_id?: number | string;
        };
      };
    };

    try {
      const meta = await ensureTables(sql);

      // 1) Handle Inline Callback Queries (set_lang_*, accept_rules_*, approve_dev_*, reject_dev_*)
      if (update?.callback_query) {
        const cb = update.callback_query;
        const cbId = String(cb.id || '');
        const clickerId = toDigitsOrDefault(cb.from?.id, '');
        const rawClickerId = String(cb.from?.id ?? '').trim();
        const cbData = String(cb.data || '').trim();
        const msgChatId = cb.message?.chat?.id;
        const msgId = cb.message?.message_id;

        // 1A) Language selection callback (set_lang_uz | set_lang_ru | set_lang_en)
        const langMatch = cbData.match(/^set_lang_(uz|ru|en)$/);
        if (langMatch) {
          const chosenLang = langMatch[1] as BotLang;
          const copy = BOT_COPY[chosenLang];
          const clickerName =
            [cb.from?.first_name, cb.from?.last_name]
              .filter(Boolean)
              .join(' ')
              .trim() || 'Developer';
          const clickerUsername = cb.from?.username
            ? `@${String(cb.from.username).replace(/^@+/, '')}`
            : '';

          const userRecord = clickerId
            ? await upsertBotUserFields(sql, meta, clickerId, {
                lang: chosenLang,
                full_name: clickerName,
                ...(clickerUsername ? { telegram_username: clickerUsername } : {}),
              })
            : null;

          if (cbId) {
            await callDevsBotApi(botToken, 'answerCallbackQuery', {
              callback_query_id: cbId,
              text: copy.langName,
            });
          }

          if (msgChatId && msgId) {
            await callDevsBotApi(botToken, 'editMessageText', {
              chat_id: msgChatId,
              message_id: msgId,
              parse_mode: 'HTML',
              text: copy.langSavedNotice,
              reply_markup: { inline_keyboard: [] },
            });
          }

          const targetChat = msgChatId || rawClickerId;
          if (!targetChat || !clickerId) {
            res.json({ ok: true });
            return;
          }

          const currentRole = String(userRecord?.role || '');
          const currentStatus = String(userRecord?.status || '');
          const rulesAccepted = Boolean(userRecord?.rules_accepted);

          if (currentRole === 'developer' || currentStatus === 'approved') {
            await callDevsBotApi(botToken, 'sendMessage', {
              chat_id: targetChat,
              parse_mode: 'HTML',
              text: copy.approvedGreeting(escapeTelegramHtml(clickerName)),
              reply_markup: {
                inline_keyboard: [
                  [{ text: copy.openStoreButton, url: STORE_PUBLIC_URL }],
                ],
              },
            });
            res.json({ ok: true });
            return;
          }

          if (currentRole === 'pending_dev') {
            if (!rulesAccepted) {
              await sendStep3RulesMessage(botToken, targetChat, chosenLang, clickerId);
            } else {
              await callDevsBotApi(botToken, 'sendMessage', {
                chat_id: targetChat,
                text: copy.pendingReviewNotice,
              });
            }
            res.json({ ok: true });
            return;
          }

          if (currentRole === 'draft_skills' && userRecord?.phone_number) {
            await callDevsBotApi(botToken, 'sendMessage', {
              chat_id: targetChat,
              parse_mode: 'HTML',
              text: copy.step2SkillsPrompt(
                escapeTelegramHtml(String(userRecord.phone_number))
              ),
              reply_markup: { remove_keyboard: true },
            });
            res.json({ ok: true });
            return;
          }

          await upsertBotUserFields(sql, meta, clickerId, {
            full_name: clickerName,
            studio_name: String(userRecord?.studio_name || '').trim() || clickerName,
            ...(clickerUsername ? { telegram_username: clickerUsername } : {}),
            lang: chosenLang,
            role: 'draft_phone',
            status: 'pending',
            rules_accepted: false,
          });
          await sendStep1PhonePrompt(botToken, targetChat, chosenLang, clickerName);
          res.json({ ok: true });
          return;
        }

        // 1B) Applicant accepts official rules (accept_rules_<id>)
        const rulesMatch = cbData.match(/^accept_rules_([a-zA-Z0-9_-]{1,64})$/);
        if (rulesMatch) {
          const targetId = rulesMatch[1];
          const existingRows = (await sql.query(
            `SELECT ${WANEY_USERS_SELECT_COLUMNS}
             FROM waney_users
             WHERE telegram_id::text = $1 OR id::text = $1
             LIMIT 1`,
            [targetId]
          )) as Array<Record<string, unknown>>;
          const applicant = existingRows[0];
          const userLang = normalizeBotLang(applicant?.lang);
          const copy = BOT_COPY[userLang];

          if (rawClickerId !== targetId && clickerId !== targetId) {
            if (cbId) {
              await callDevsBotApi(botToken, 'answerCallbackQuery', {
                callback_query_id: cbId,
                text: copy.onlyOwnRulesError,
                show_alert: true,
              });
            }
            res.json({ ok: true });
            return;
          }

          const now = new Date().toISOString();
          const updatedRows = (await sql.query(
            `UPDATE waney_users
             SET rules_accepted = TRUE, updated_at = $1
             WHERE telegram_id::text = $2 OR id::text = $2
             RETURNING ${WANEY_USERS_SELECT_COLUMNS}`,
            [now, targetId]
          )) as Array<Record<string, unknown>>;
          const updatedApplicant = updatedRows[0] ?? applicant;
          const isAlreadyApproved =
            updatedApplicant?.role === 'developer' ||
            updatedApplicant?.status === 'approved';

          if (cbId) {
            await callDevsBotApi(botToken, 'answerCallbackQuery', {
              callback_query_id: cbId,
              text: copy.rulesConfirmedCallback,
            });
          }

          if (msgChatId && msgId) {
            const footer = isAlreadyApproved
              ? copy.rulesAcceptedApprovedFooter
              : copy.rulesAcceptedUnderReviewFooter;
            await callDevsBotApi(botToken, 'editMessageText', {
              chat_id: msgChatId,
              message_id: msgId,
              text: `${OFFICIAL_RULES_TEXT[userLang]}\n\n━━━━━━━━━━━━━━\n${footer}`,
              reply_markup: isAlreadyApproved
                ? {
                    inline_keyboard: [
                      [{ text: copy.openStoreButton, url: STORE_PUBLIC_URL }],
                    ],
                  }
                : { inline_keyboard: [] },
            });
          }

          res.json({ ok: true });
          return;
        }

        // 1C) Super Admin moderation callbacks (approve_dev_<id> | reject_dev_<id>)
        if (rawClickerId !== SUPER_ADMIN_TELEGRAM_ID) {
          if (cbId) {
            await callDevsBotApi(botToken, 'answerCallbackQuery', {
              callback_query_id: cbId,
              text: 'Faqat Super Admin uchun ruxsat.',
              show_alert: true,
            });
          }
          res.json({ ok: true });
          return;
        }

        const adminMatch = cbData.match(/^(approve_dev_|reject_dev_)([a-zA-Z0-9_-]{1,64})$/);
        if (!adminMatch) {
          if (cbId) {
            await callDevsBotApi(botToken, 'answerCallbackQuery', {
              callback_query_id: cbId,
              text: 'Noma’lum amal.',
            });
          }
          res.json({ ok: true });
          return;
        }

        const isApprove = adminMatch[1] === 'approve_dev_';
        const targetId = adminMatch[2];
        const nextRole = isApprove ? 'developer' : 'rejected';
        const nextStatus = isApprove ? 'approved' : 'rejected';
        const now = new Date().toISOString();

        const updatedRows = (await sql.query(
          `UPDATE waney_users
           SET role = $1, status = $2, updated_at = $3
           WHERE telegram_id::text = $4 OR id::text = $4
           RETURNING ${WANEY_USERS_SELECT_COLUMNS}`,
          [nextRole, nextStatus, now, targetId]
        )) as Array<Record<string, unknown>>;

        const applicant = updatedRows[0];
        const applicantLang = normalizeBotLang(applicant?.lang);
        const applicantCopy = BOT_COPY[applicantLang];
        const applicantChatId = String(
          applicant?.telegram_id ?? (/^\d{4,20}$/.test(targetId) ? targetId : '')
        ).trim();

        if (cbId) {
          await callDevsBotApi(botToken, 'answerCallbackQuery', {
            callback_query_id: cbId,
            text: isApprove ? '✅ Tasdiqlandi!' : '❌ Rad etildi.',
          });
        }

        if (msgChatId && msgId) {
          const originalText = String(cb.message?.text || '').trim();
          const statusStamp = isApprove ? '✅ Tasdiqlandi' : '❌ Rad etildi';
          const editedText = `${escapeTelegramHtml(originalText)}\n\n<b>Holat:</b> ${statusStamp}`;
          await callDevsBotApi(botToken, 'editMessageText', {
            chat_id: msgChatId,
            message_id: msgId,
            text: editedText,
            parse_mode: 'HTML',
            reply_markup: { inline_keyboard: [] },
          });
        }

        if (applicantChatId) {
          if (isApprove) {
            await callDevsBotApi(botToken, 'sendMessage', {
              chat_id: applicantChatId,
              parse_mode: 'HTML',
              text: applicantCopy.approvedNotify,
              reply_markup: {
                inline_keyboard: [
                  [
                    {
                      text: applicantCopy.openStoreButton,
                      url: STORE_PUBLIC_URL,
                    },
                  ],
                ],
              },
            });
          } else {
            await callDevsBotApi(botToken, 'sendMessage', {
              chat_id: applicantChatId,
              parse_mode: 'HTML',
              text: applicantCopy.rejectedNotify,
            });
          }
        }

        res.json({ ok: true });
        return;
      }

      // 2) Handle Applicant Messages (/start | /lang -> Phone Contact -> Skills -> Rules & Admin)
      const message = update?.message;
      if (!message || !message.from || !message.chat?.id) {
        res.json({ ok: true });
        return;
      }

      if (message.chat.type && message.chat.type !== 'private') {
        res.json({ ok: true });
        return;
      }

      const tgId = toDigitsOrDefault(message.from.id, '');
      const chatId = message.chat.id;
      if (!tgId) {
        res.json({ ok: true });
        return;
      }

      const fullName =
        [message.from.first_name, message.from.last_name]
          .filter(Boolean)
          .join(' ')
          .trim() || 'Developer';
      const username = message.from.username
        ? `@${String(message.from.username).replace(/^@+/, '')}`
        : '';
      const text = typeof message.text === 'string' ? message.text.trim() : '';

      // /start or /lang command: show 3-language selector
      if (
        text === '/start' ||
        text.startsWith('/start ') ||
        text === '/lang' ||
        text.startsWith('/lang ')
      ) {
        const existingRows = (await sql.query(
          `SELECT ${WANEY_USERS_SELECT_COLUMNS}
           FROM waney_users
           WHERE telegram_id::text = $1
           LIMIT 1`,
          [tgId]
        )) as Array<Record<string, unknown>>;
        const existing = existingRows[0];

        if (!existing) {
          await upsertBotUserFields(sql, meta, tgId, {
            full_name: fullName,
            studio_name: fullName,
            telegram_username: username,
            role: 'draft_phone',
            status: 'pending',
            lang: 'uz',
            rules_accepted: false,
          });
        } else {
          await upsertBotUserFields(sql, meta, tgId, {
            full_name: fullName,
            ...(username ? { telegram_username: username } : {}),
          });
        }

        await sendLanguageSelectionMessage(botToken, chatId);
        res.json({ ok: true });
        return;
      }

      // Fetch current applicant state & saved language
      const currentRows = (await sql.query(
        `SELECT ${WANEY_USERS_SELECT_COLUMNS}
         FROM waney_users
         WHERE telegram_id::text = $1
         LIMIT 1`,
        [tgId]
      )) as Array<Record<string, unknown>>;
      const currentUser = currentRows[0];
      const userLang = normalizeBotLang(currentUser?.lang);
      const copy = BOT_COPY[userLang];

      // Step 1 completion: Phone Contact shared
      if (message.contact?.phone_number) {
        if (
          message.contact.user_id &&
          String(message.contact.user_id) !== tgId
        ) {
          await callDevsBotApi(botToken, 'sendMessage', {
            chat_id: chatId,
            text: copy.ownPhoneOnly,
          });
          res.json({ ok: true });
          return;
        }

        const rawPhone = String(message.contact.phone_number).trim();
        const normalizedPhone = rawPhone.startsWith('+')
          ? rawPhone
          : `+${rawPhone}`;

        await upsertBotUserFields(sql, meta, tgId, {
          full_name: fullName,
          studio_name: String(currentUser?.studio_name || '').trim() || fullName,
          telegram_username: username,
          phone_number: normalizedPhone,
          lang: userLang,
          role: 'draft_skills',
          status: 'pending',
        });

        await callDevsBotApi(botToken, 'sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text: copy.step2SkillsPrompt(escapeTelegramHtml(normalizedPhone)),
          reply_markup: {
            remove_keyboard: true,
          },
        });

        res.json({ ok: true });
        return;
      }

      if (!currentUser) {
        await sendLanguageSelectionMessage(botToken, chatId);
        res.json({ ok: true });
        return;
      }

      const currentRole = String(currentUser.role || '');

      if (currentRole === 'draft_phone') {
        await callDevsBotApi(botToken, 'sendMessage', {
          chat_id: chatId,
          text: copy.step1Reminder,
          reply_markup: {
            keyboard: [
              [
                {
                  text: copy.sharePhoneButton,
                  request_contact: true,
                },
              ],
            ],
            resize_keyboard: true,
            one_time_keyboard: true,
          },
        });
        res.json({ ok: true });
        return;
      }

      // Step 2 completion -> Step 3 (Rules & Anti-Ban Warning) + Admin Card
      if (currentRole === 'draft_skills') {
        if (!text || text.startsWith('/') || text.length < 5) {
          await callDevsBotApi(botToken, 'sendMessage', {
            chat_id: chatId,
            text: copy.step2ValidationError,
          });
          res.json({ ok: true });
          return;
        }

        const savedUser = await upsertBotUserFields(sql, meta, tgId, {
          full_name: fullName,
          studio_name: String(currentUser.studio_name || '').trim() || fullName,
          telegram_username: username || String(currentUser.telegram_username || ''),
          bio: text,
          lang: userLang,
          role: 'pending_dev',
          status: 'pending',
          rules_accepted: false,
        });

        const phoneDisplay = String(
          savedUser?.phone_number || currentUser.phone_number || 'Kiritilmagan'
        );
        const usernameDisplay =
          username || String(savedUser?.telegram_username || '') || 'Yo‘q';

        // 1) Forward full application card to Super Admin (8764505239)
        const adminCard = [
          '🆕 <b>Yangi Developer Arizasi</b>',
          '',
          `🌐 <b>Til:</b> ${copy.langName}`,
          `👤 <b>Ism:</b> ${escapeTelegramHtml(fullName)}`,
          `✈️ <b>Username:</b> ${escapeTelegramHtml(usernameDisplay)}`,
          `📞 <b>Telefon:</b> <code>${escapeTelegramHtml(phoneDisplay)}</code>`,
          `🆔 <b>Telegram ID:</b> <code>${escapeTelegramHtml(tgId)}</code>`,
          '',
          `💻 <b>Skills / Portfolio:</b>\n${escapeTelegramHtml(text)}`,
          '',
          '<i>Powered by Waney &amp; Co</i>',
        ].join('\n');

        await callDevsBotApi(botToken, 'sendMessage', {
          chat_id: SUPER_ADMIN_TELEGRAM_ID,
          parse_mode: 'HTML',
          text: adminCard,
          disable_web_page_preview: true,
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: '✅ Tasdiqlash',
                  callback_data: `approve_dev_${tgId}`,
                },
                {
                  text: '❌ Rad etish',
                  callback_data: `reject_dev_${tgId}`,
                },
              ],
            ],
          },
        });

        // 2) Send mandatory Official Rules & Anti-Ban Warning in chosen language
        await sendStep3RulesMessage(botToken, chatId, userLang, tgId);

        res.json({ ok: true });
        return;
      }

      if (currentRole === 'pending_dev' || currentUser.status === 'pending') {
        if (!currentUser.rules_accepted) {
          await sendStep3RulesMessage(botToken, chatId, userLang, tgId);
        } else {
          await callDevsBotApi(botToken, 'sendMessage', {
            chat_id: chatId,
            text: copy.pendingReviewNotice,
          });
        }
        res.json({ ok: true });
        return;
      }

      if (currentRole === 'developer' || currentUser.status === 'approved') {
        await callDevsBotApi(botToken, 'sendMessage', {
          chat_id: chatId,
          parse_mode: 'HTML',
          text: copy.approvedGreeting(escapeTelegramHtml(fullName)),
          reply_markup: {
            inline_keyboard: [
              [
                {
                  text: copy.openStoreButton,
                  url: STORE_PUBLIC_URL,
                },
              ],
            ],
          },
        });
        res.json({ ok: true });
        return;
      }

      await callDevsBotApi(botToken, 'sendMessage', {
        chat_id: chatId,
        text: copy.sendStartPrompt,
      });
      res.json({ ok: true });
    } catch (err) {
      console.error('[POST /api/devs-bot/webhook]', getErrorMessage(err));
      res.status(500).json({ ok: false, error: getErrorMessage(err) });
    }
  });

async function startServer(): Promise<void> {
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
    const noCacheFiles = new Set([
      'index.html',
      'sw.js',
      'version.json',
      'manifest.json',
    ]);
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          const normalized = filePath.replace(/\\/g, '/');
          const baseName = path.basename(normalized);
          if (noCacheFiles.has(baseName)) {
            res.setHeader(
              'Cache-Control',
              'no-cache, no-store, must-revalidate'
            );
            res.setHeader('Pragma', 'no-cache');
            res.setHeader('Expires', '0');
          } else if (normalized.includes('/assets/')) {
            res.setHeader(
              'Cache-Control',
              'public, max-age=31536000, immutable'
            );
          }
        },
      })
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const startupSql = getSql();
  if (startupSql) {
    void ensureTables(startupSql).catch((err) => {
      console.error('[startup ensureTables]', getErrorMessage(err));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  void startServer();
}

export default app;
