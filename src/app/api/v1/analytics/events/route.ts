import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const path = String(body.path || '/').slice(0, 200);
    if (path.startsWith('/admin')) {
      return new NextResponse(null, { status: 204 });
    }

    const visitorId = String(body.visitor_id || body.visitorId || 'anon').slice(0, 64);
    const referrer = body.referrer ? String(body.referrer).slice(0, 300) : 'direct';
    const device = String(body.device || 'desktop').slice(0, 32);
    const locale = String(body.locale || 'zh-CN').slice(0, 32);
    const language = String(body.language || 'zh-CN').slice(0, 32);
    const ipAddress =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';

    await prisma.analyticsEvent.create({
      data: {
        visitorId,
        path,
        referrer: referrer || 'direct',
        device,
        locale,
        language,
        ipAddress,
        country: '中国',
        region: '北京',
        city: '北京',
        isp: 'Local Educational Network',
      },
    });

    return new NextResponse(null, { status: 204 });
  } catch {
    return new NextResponse(null, { status: 204 });
  }
}
