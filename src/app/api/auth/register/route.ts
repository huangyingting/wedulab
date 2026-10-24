import { NextRequest, NextResponse } from 'next/server';
import { redeemInvitationAndRegister } from '@/lib/admission';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const code = String(body.code || '').trim();
    const email = String(body.email || '').trim();
    const name = String(body.name || '').trim();
    const password = String(body.password || '');

    if (!code) {
      return NextResponse.json(
        { error: '本平台采用邀请制注册，请提供有效的单次邀请码。' },
        { status: 403 }
      );
    }

    const ipAddress =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const userAgent = req.headers.get('user-agent') || undefined;

    const user = await redeemInvitationAndRegister({
      code,
      email,
      name,
      password,
      ipAddress,
      userAgent,
    });

    return NextResponse.json(
      {
        ok: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          status: user.status,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    const message = err instanceof Error ? err.message : '注册失败，请检查输入信息。';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
