import { NextRequest, NextResponse } from 'next/server';
import { getShanghaiToday, isAnalyticsAuthenticated } from '@/lib/analytics-auth';
import { prisma } from '@/lib/prisma';

function buildDateList(from: string, to: string): string[] {
  const dates: string[] = [];
  const start = new Date(`${from}T12:00:00Z`);
  const end = new Date(`${to}T12:00:00Z`);
  for (let d = new Date(start); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    dates.push(d.toISOString().slice(0, 10));
    if (dates.length > 366) break;
  }
  return dates.length ? dates : [from];
}

export async function GET(req: NextRequest) {
  const authed = await isAnalyticsAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: '未登录或会话已过期' }, { status: 401 });
  }

  const today = getShanghaiToday();
  const from = req.nextUrl.searchParams.get('from') || today;
  const to = req.nextUrl.searchParams.get('to') || today;

  const startDate = new Date(`${from}T00:00:00+08:00`);
  const endDate = new Date(`${to}T23:59:59.999+08:00`);

  const dateKeys = buildDateList(from, to);
  const periodDays = dateKeys.length;
  const prevEndObj = new Date(`${from}T12:00:00Z`);
  prevEndObj.setUTCDate(prevEndObj.getUTCDate() - 1);
  const prevStartObj = new Date(prevEndObj);
  prevStartObj.setUTCDate(prevStartObj.getUTCDate() - periodDays + 1);
  const prevFrom = prevStartObj.toISOString().slice(0, 10);
  const prevTo = prevEndObj.toISOString().slice(0, 10);
  const prevStartDate = new Date(`${prevFrom}T00:00:00+08:00`);
  const prevEndDate = new Date(`${prevTo}T23:59:59.999+08:00`);

  const [events, prevEvents, priorVisitors] = await Promise.all([
    prisma.analyticsEvent.findMany({
      where: {
        createdAt: {
          gte: startDate,
          lte: endDate,
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    prisma.analyticsEvent.findMany({
      where: {
        createdAt: {
          gte: prevStartDate,
          lte: prevEndDate,
        },
      },
      select: { visitorId: true, ipAddress: true },
    }),
    prisma.analyticsEvent.findMany({
      where: {
        createdAt: {
          lt: startDate,
        },
      },
      distinct: ['visitorId'],
      select: { visitorId: true },
    }),
  ]);

  const dailyMap = new Map<string, { pv: number; visitors: Set<string> }>();
  for (const key of dateKeys) {
    dailyMap.set(key, { pv: 0, visitors: new Set() });
  }

  const hourlyMap = new Map<string, { pv: number; visitors: Set<string> }>();
  for (let h = 0; h < 24; h++) {
    hourlyMap.set(String(h), { pv: 0, visitors: new Set() });
  }

  const weekdayMap = new Map<string, { pv: number; visitors: Set<string> }>();
  for (let w = 0; w < 7; w++) {
    weekdayMap.set(String(w), { pv: 0, visitors: new Set() });
  }

  const pagesMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const refMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const deviceMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const countryMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const regionMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const networkMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const countryLangMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const langMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const localeMap = new Map<string, { pv: number; visitors: Set<string> }>();
  const visitorCounts = new Map<string, number>();
  const uniqueIps = new Set<string>();

  const bump = (
    map: Map<string, { pv: number; visitors: Set<string> }>,
    key: string,
    visitorId: string
  ) => {
    const entry = map.get(key) || { pv: 0, visitors: new Set<string>() };
    entry.pv += 1;
    entry.visitors.add(visitorId);
    map.set(key, entry);
  };

  for (const ev of events) {
    const shanghaiDate = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Shanghai',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(ev.createdAt);

    const shanghaiHour =
      Number(
        new Intl.DateTimeFormat('en-US', {
          timeZone: 'Asia/Shanghai',
          hour: 'numeric',
          hour12: false,
        }).format(ev.createdAt)
      ) % 24;

    const weekday = new Date(`${shanghaiDate}T12:00:00Z`).getUTCDay();
    const country = ev.country || '中国';
    const language = ev.language || 'zh-CN';

    bump(dailyMap, shanghaiDate, ev.visitorId);
    bump(hourlyMap, String(shanghaiHour), ev.visitorId);
    bump(weekdayMap, String(weekday), ev.visitorId);
    bump(pagesMap, ev.path || '/', ev.visitorId);
    bump(refMap, ev.referrer || 'direct', ev.visitorId);
    bump(deviceMap, ev.device || 'desktop', ev.visitorId);
    bump(countryMap, country, ev.visitorId);
    bump(regionMap, `${country} / ${ev.region || '北京'}`, ev.visitorId);
    bump(networkMap, ev.isp || 'Local Network', ev.visitorId);
    bump(countryLangMap, `${country} · ${language}`, ev.visitorId);
    bump(langMap, language, ev.visitorId);
    bump(localeMap, ev.locale || 'zh-CN', ev.visitorId);

    visitorCounts.set(ev.visitorId, (visitorCounts.get(ev.visitorId) || 0) + 1);
    if (ev.ipAddress) uniqueIps.add(ev.ipAddress);
  }

  const toSortedRows = (
    map: Map<string, { pv: number; visitors: Set<string> }>,
    limit = 30
  ) =>
    Array.from(map.entries())
      .map(([key, val]) => ({ key, pv: val.pv, uv: val.visitors.size }))
      .sort((a, b) => b.pv - a.pv)
      .slice(0, limit);

  const depthBuckets: Record<string, { pv: number; uv: number }> = {
    '1': { pv: 0, uv: 0 },
    '2': { pv: 0, uv: 0 },
    '3-5': { pv: 0, uv: 0 },
    '6-10': { pv: 0, uv: 0 },
    '11+': { pv: 0, uv: 0 },
  };
  for (const count of visitorCounts.values()) {
    const key =
      count === 1 ? '1' : count === 2 ? '2' : count <= 5 ? '3-5' : count <= 10 ? '6-10' : '11+';
    depthBuckets[key].uv += 1;
    depthBuckets[key].pv += count;
  }

  const pv = events.length;
  const uv = visitorCounts.size;
  const priorVisitorSet = new Set(priorVisitors.map((v) => v.visitorId));
  let newVisitors = 0;
  for (const vid of visitorCounts.keys()) {
    if (!priorVisitorSet.has(vid)) {
      newVisitors += 1;
    }
  }

  const prevVisitorSet = new Set<string>();
  const prevIpSet = new Set<string>();
  for (const pev of prevEvents) {
    prevVisitorSet.add(pev.visitorId);
    if (pev.ipAddress) prevIpSet.add(pev.ipAddress);
  }

  return NextResponse.json({
    from,
    to,
    timezone: 'Asia/Shanghai',
    pv,
    uv,
    unique_ips: uniqueIps.size,
    new_visitors: newVisitors,
    previous: {
      from: prevFrom,
      to: prevTo,
      pv: prevEvents.length,
      uv: prevVisitorSet.size,
      unique_ips: prevIpSet.size,
    },
    daily: dateKeys.map((key) => {
      const item = dailyMap.get(key);
      return { key, pv: item?.pv || 0, uv: item?.visitors.size || 0 };
    }),
    hourly: Array.from(hourlyMap.entries()).map(([key, val]) => ({
      key,
      pv: val.pv,
      uv: val.visitors.size,
    })),
    weekdays: Array.from(weekdayMap.entries()).map(([key, val]) => ({
      key,
      pv: val.pv,
      uv: val.visitors.size,
    })),
    pages: toSortedRows(pagesMap, 100),
    referrers: toSortedRows(refMap),
    devices: toSortedRows(deviceMap),
    depth: Object.entries(depthBuckets)
      .filter(([, val]) => val.uv > 0)
      .map(([key, val]) => ({ key, pv: val.pv, uv: val.uv })),
    countries: toSortedRows(countryMap),
    regions: toSortedRows(regionMap),
    networks: toSortedRows(networkMap),
    country_languages: toSortedRows(countryLangMap),
    languages: toSortedRows(langMap),
    locales: toSortedRows(localeMap),
  });
}
