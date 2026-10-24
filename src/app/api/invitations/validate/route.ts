import { NextRequest, NextResponse } from 'next/server';
import { validateInvitationCode } from '@/lib/admission';
import { checkRateLimit } from '@/lib/rate-limit';

export async function GET(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
  const rl = checkRateLimit(`invite-validate:${ip}`, 40, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { valid: false, reason: '请求过于频繁，请稍后再试。' },
      { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
    );
  }

  const code = req.nextUrl.searchParams.get('code') || '';
  const email = req.nextUrl.searchParams.get('email') || undefined;
  const result = await validateInvitationCode(code, email);

  if (!result.valid) {
    return NextResponse.json(
      { valid: false, reason: result.reason },
      { status: 200 }
    );
  }

  return NextResponse.json({
    valid: true,
    code: result.invitation.code,
    role: result.invitation.role,
    email: result.invitation.email,
    note: result.invitation.note,
    maxUses: result.invitation.maxUses,
    usedCount: result.invitation.usedCount,
    expiresAt: result.invitation.expiresAt.toISOString(),
  });
}
