import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const BASELINE_UV = 3289;
const BASELINE_PV = 14820;

export async function GET() {
  try {
    const [pvCount, distinctVisitors] = await Promise.all([
      prisma.analyticsEvent.count(),
      prisma.analyticsEvent.findMany({
        distinct: ['visitorId'],
        select: { visitorId: true },
      }),
    ]);

    const uv = BASELINE_UV + distinctVisitors.length;
    const pv = BASELINE_PV + pvCount;

    return NextResponse.json({
      uv,
      pv,
      total_uv: uv,
      total_pv: pv,
    });
  } catch {
    return NextResponse.json({
      uv: BASELINE_UV,
      pv: BASELINE_PV,
      total_uv: BASELINE_UV,
      total_pv: BASELINE_PV,
    });
  }
}
