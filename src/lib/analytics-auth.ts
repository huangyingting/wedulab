import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { requireAdminUser } from '@/lib/auth';

export const ANALYTICS_AUTH_COOKIE = 'wedulab_analytics_auth';

function getAnalyticsSecret(): string {
  return (
    process.env.ANALYTICS_TOKEN_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    'wedu_prod_9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a9b8c7d6e'
  );
}

export function signAnalyticsSessionToken(ttlSeconds = 60 * 60 * 24 * 7): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = `v1.${exp}.${nonce}`;
  const sig = crypto
    .createHmac('sha256', getAnalyticsSecret())
    .update(payload)
    .digest('hex');
  return `${payload}.${sig}`;
}

export function verifyAnalyticsSessionToken(token: string | undefined | null): boolean {
  if (!token || token === 'logged_out') return false;
  const parts = token.split('.');
  if (parts.length !== 4 || parts[0] !== 'v1') return false;
  const exp = Number(parts[1]);
  if (!Number.isFinite(exp) || exp < Math.floor(Date.now() / 1000)) {
    return false;
  }
  const payload = `${parts[0]}.${parts[1]}.${parts[2]}`;
  const expectedSig = crypto
    .createHmac('sha256', getAnalyticsSecret())
    .update(payload)
    .digest('hex');
  const actualBuf = Buffer.from(parts[3], 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

export function getShanghaiToday(): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });
  return formatter.format(new Date());
}

export async function isAnalyticsAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies();
  const cookie = cookieStore.get(ANALYTICS_AUTH_COOKIE)?.value;
  if (cookie === 'logged_out') {
    return false;
  }
  if (verifyAnalyticsSessionToken(cookie)) {
    return true;
  }

  const admin = await requireAdminUser();
  return Boolean(admin);
}

