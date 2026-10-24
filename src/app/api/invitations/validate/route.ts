import { NextRequest, NextResponse } from 'next/server';
import { validateInvitationCode } from '@/lib/admission';

export async function GET(req: NextRequest) {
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
