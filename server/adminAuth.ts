import crypto from 'crypto';

function resolveSessionSecret(): string {
  const explicit = (process.env.ADMIN_SESSION_SECRET || '').trim();
  if (explicit) {
    return explicit;
  }
  const envSeed =
    (process.env.ADMIN_PASSCODE || '').trim() ||
    (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (envSeed) {
    return crypto
      .createHmac('sha256', envSeed)
      .update('magalirmart-admin-session-v1')
      .digest('hex');
  }
  return crypto.randomBytes(32).toString('hex');
}

const SESSION_SECRET = resolveSessionSecret();

const TOKEN_PREFIX = 'mm_admin.';
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 8;

interface ClaimedAdminCredential {
  email: string;
  salt: string;
  hashHex: string;
  claimedAt: string;
}

interface LoginAttemptState {
  count: number;
  resetAt: number;
}

let claimedCredential: ClaimedAdminCredential | null = null;
const loginAttempts = new Map<string, LoginAttemptState>();

function normalizeEmail(raw: string): string {
  return raw.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getEnvAdminPasscode(): string {
  return (process.env.ADMIN_PASSCODE || '').trim();
}

function getEnvAdminEmail(): string {
  return normalizeEmail(process.env.ADMIN_EMAIL || process.env.PRIMARY_ADMIN_EMAIL || '');
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(payloadB64)
    .digest('base64url');
}

function issueAdminToken(email: string): string {
  const payload = {
    sub: 'admin-console',
    email: normalizeEmail(email),
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS,
  };
  const payloadB64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(payloadB64);
  return `${TOKEN_PREFIX}${payloadB64}.${sig}`;
}

function constantTimeDigestEquals(a: string, b: string): boolean {
  const digestA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const digestB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(digestA, digestB);
}

export function isAdminSessionToken(token: string): boolean {
  return token.startsWith(TOKEN_PREFIX);
}

export function verifyAdminSessionToken(
  token: string
): { valid: true; email: string } | { valid: false } {
  if (!token.startsWith(TOKEN_PREFIX)) {
    return { valid: false };
  }
  const rest = token.slice(TOKEN_PREFIX.length);
  const dotIdx = rest.indexOf('.');
  if (dotIdx <= 0) {
    return { valid: false };
  }
  const payloadB64 = rest.slice(0, dotIdx);
  const sigB64 = rest.slice(dotIdx + 1);
  if (!payloadB64 || !sigB64) {
    return { valid: false };
  }

  const expectedSig = signPayload(payloadB64);
  const providedBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return { valid: false };
  }

  try {
    const parsed = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8')) as {
      sub?: string;
      email?: string;
      role?: string;
      exp?: number;
    };
    if (
      parsed.sub !== 'admin-console' ||
      parsed.role !== 'admin' ||
      typeof parsed.email !== 'string' ||
      typeof parsed.exp !== 'number' ||
      parsed.exp <= Date.now()
    ) {
      return { valid: false };
    }
    return { valid: true, email: normalizeEmail(parsed.email) };
  } catch {
    return { valid: false };
  }
}

export function getAdminAuthStatus(): {
  envConfigured: boolean;
  claimed: boolean;
  configuredEmailHint: boolean;
  statelessPreview: boolean;
} {
  const envConfigured = Boolean(getEnvAdminPasscode());
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  return {
    envConfigured,
    claimed: Boolean(claimedCredential),
    configuredEmailHint: Boolean(getEnvAdminEmail()),
    statelessPreview: isServerless && !envConfigured,
  };
}

export function claimFirstRunAdmin(params: {
  email: string;
  password: string;
}): { ok: true; token: string; email: string } | { ok: false; status: number; error: string } {
  if (getEnvAdminPasscode()) {
    return {
      ok: false,
      status: 409,
      error: 'Admin credentials are already configured via environment secrets.',
    };
  }
  if (claimedCredential) {
    return {
      ok: false,
      status: 409,
      error: 'Admin access has already been claimed on this server. Sign in instead.',
    };
  }

  const email = normalizeEmail(params.email || '');
  const password = String(params.password || '');
  if (!isValidEmail(email)) {
    return { ok: false, status: 400, error: 'Please enter a valid admin email address.' };
  }
  if (password.length < 6 || password.length > 128) {
    return {
      ok: false,
      status: 400,
      error: 'Admin password must be between 6 and 128 characters.',
    };
  }

  const envEmail = getEnvAdminEmail();
  if (envEmail && email !== envEmail) {
    return {
      ok: false,
      status: 403,
      error: 'Admin email must match the configured primary admin email.',
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(password, salt, 64).toString('hex');
  claimedCredential = {
    email,
    salt,
    hashHex,
    claimedAt: new Date().toISOString(),
  };

  return {
    ok: true,
    token: issueAdminToken(email),
    email,
  };
}

export function loginAdminWithPassword(params: {
  email: string;
  password: string;
  clientIp: string;
}): { ok: true; token: string; email: string } | { ok: false; status: number; error: string } {
  const now = Date.now();
  const ipKey = params.clientIp || 'unknown';
  const attempt = loginAttempts.get(ipKey);
  if (attempt && attempt.resetAt > now && attempt.count >= MAX_FAILED_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      error: 'Too many failed login attempts. Please try again in 15 minutes.',
    };
  }

  const email = normalizeEmail(params.email || '');
  const password = String(params.password || '');
  if (!isValidEmail(email) || !password) {
    return { ok: false, status: 400, error: 'Valid admin email and password are required.' };
  }

  const envPasscode = getEnvAdminPasscode();
  const envEmail = getEnvAdminEmail();

  let matched = false;

  if (envPasscode) {
    // Configured process.env passcode always overrides any claimed fallback hash
    const emailOk = !envEmail || email === envEmail;
    const passOk = constantTimeDigestEquals(password, envPasscode);
    matched = emailOk && passOk;
  } else if (claimedCredential) {
    const emailOk = email === claimedCredential.email;
    const derived = crypto.scryptSync(password, claimedCredential.salt, 64);
    const stored = Buffer.from(claimedCredential.hashHex, 'hex');
    const passOk =
      derived.length === stored.length && crypto.timingSafeEqual(derived, stored);
    matched = emailOk && passOk;
  } else {
    return {
      ok: false,
      status: 404,
      error: 'No admin password has been set yet. Complete the first-run setup below.',
    };
  }

  if (!matched) {
    const prev = attempt && attempt.resetAt > now ? attempt : { count: 0, resetAt: now + RATE_LIMIT_WINDOW_MS };
    loginAttempts.set(ipKey, { count: prev.count + 1, resetAt: prev.resetAt });
    return { ok: false, status: 401, error: 'Invalid admin email or password.' };
  }

  loginAttempts.delete(ipKey);
  return {
    ok: true,
    token: issueAdminToken(email),
    email,
  };
}
