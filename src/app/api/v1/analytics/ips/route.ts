import { NextRequest, NextResponse } from 'next/server';
import { isAnalyticsAuthenticated } from '@/lib/analytics-auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const authed = await isAnalyticsAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 });
  }

  const page = Math.max(1, Number(req.nextUrl.searchParams.get('page') || 1));
  const size = Math.min(100, Math.max(1, Number(req.nextUrl.searchParams.get('size') || 20)));
  const sort = (req.nextUrl.searchParams.get('sort') || 'pv').trim();
  const q = (req.nextUrl.searchParams.get('q') || '').trim().toLowerCase();
  const from = req.nextUrl.searchParams.get('from');
  const to = req.nextUrl.searchParams.get('to');

  const where =
    from && to
      ? {
          createdAt: {
            gte: new Date(`${from}T00:00:00+08:00`),
            lte: new Date(`${to}T23:59:59.999+08:00`),
          },
        }
      : undefined;

  const events = await prisma.analyticsEvent.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    take: 5000,
  });

  const ipMap = new Map<
    string,
    {
      ip: string;
      country: string;
      region: string;
      city: string;
      isp: string;
      pv: number;
      visitors: Set<string>;
      last_seen: number;
    }
  >();

  for (const ev of events) {
    const ip = ev.ipAddress || '127.0.0.1';
    const existing = ipMap.get(ip) || {
      ip,
      country: ev.country || '中国',
      region: ev.region || '北京',
      city: ev.city || '北京',
      isp: ev.isp || 'Local Network',
      pv: 0,
      visitors: new Set<string>(),
      last_seen: Math.floor(ev.createdAt.getTime() / 1000),
    };
    existing.pv += 1;
    existing.visitors.add(ev.visitorId);
    existing.last_seen = Math.max(existing.last_seen, Math.floor(ev.createdAt.getTime() / 1000));
    ipMap.set(ip, existing);
  }

  let items = Array.from(ipMap.values()).map((entry) => ({
    ip: entry.ip,
    country: entry.country,
    region: entry.region,
    city: entry.city,
    isp: entry.isp,
    asn: 4134,
    asn_organization: entry.isp,
    longitude: 116.407,
    latitude: 39.904,
    pv: entry.pv,
    uv: entry.visitors.size,
    last_seen: entry.last_seen,
    status: entry.ip === '127.0.0.1' ? 'private' : 'resolved',
  }));

  if (q) {
    items = items.filter(
      (item) =>
        item.ip.toLowerCase().includes(q) ||
        item.country.toLowerCase().includes(q) ||
        item.region.toLowerCase().includes(q) ||
        item.city.toLowerCase().includes(q) ||
        item.isp.toLowerCase().includes(q) ||
        item.asn_organization.toLowerCase().includes(q)
    );
  }

  if (sort === 'uv') {
    items.sort((a, b) => b.uv - a.uv || b.pv - a.pv || b.last_seen - a.last_seen);
  } else if (sort === 'recent') {
    items.sort((a, b) => b.last_seen - a.last_seen || b.pv - a.pv);
  } else {
    items.sort((a, b) => b.pv - a.pv || b.uv - a.uv || b.last_seen - a.last_seen);
  }

  const total = items.length;
  const paged = items.slice((page - 1) * size, page * size);

  return NextResponse.json({
    page,
    size,
    total,
    items: paged,
  });
}
