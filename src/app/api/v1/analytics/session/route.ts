import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';
import { verifyPassword } from '@/lib/admission';
import {
  ANALYTICS_AUTH_COOKIE,
  getShanghaiToday,
  isAnalyticsAuthenticated,
  signAnalyticsSessionToken,
} from '@/lib/analytics-auth';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/rate-limit';

function timingSafeCompareStrings(a: string, b: string): boolean {
  const bufA = crypto.createHash('sha256').update(a).digest();
  const bufB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(bufA, bufB) && a.length === b.length;
}

export async function GET() {
  const authed = await isAnalyticsAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 });
  }

  return NextResponse.json({
    authenticated: true,
    today: getShanghaiToday(),
    timezone: 'Asia/Shanghai',
  });
}

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const rl = checkRateLimit(`analytics-login:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: '尝试次数过多，请稍后再试。' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json().catch(() => ({}));
    const password = String(body.password || '');

    if (!password) {
      return NextResponse.json({ error: '请输入管理密码。' }, { status: 400 });
    }

    let matched = false;
    const envPass = process.env.ANALYTICS_ADMIN_PASSWORD;
    if (envPass && timingSafeCompareStrings(password, envPass)) {
      matched = true;
    }

    if (!matched) {
      const admins = await prisma.user.findMany({
        where: { role: 'ADMIN', status: 'ACTIVE' },
        select: { passwordHash: true },
      });
      for (const admin of admins) {
        if (verifyPassword(password, admin.passwordHash)) {
          matched = true;
          break;
        }
      }
    }

    if (!matched) {
      return NextResponse.json({ error: '密码错误，请重试。' }, { status: 401 });
    }

    const token = signAnalyticsSessionToken(60 * 60 * 24 * 7);
    const cookieStore = await cookies();
    cookieStore.set(ANALYTICS_AUTH_COOKIE, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return NextResponse.json({
      authenticated: true,
      today: getShanghaiToday(),
      timezone: 'Asia/Shanghai',
    });
  } catch {
    return NextResponse.json({ error: '登录请求异常，请稍后重试。' }, { status: 400 });
  }
}

export async function DELETE() {
  const cookieStore = await cookies();
  cookieStore.set(ANALYTICS_AUTH_COOKIE, 'logged_out', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 60 * 60 * 24,
  });
  return new NextResponse(null, { status: 204 });
}
