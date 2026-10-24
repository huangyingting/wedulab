import { NextRequest, NextResponse } from 'next/server';
import { isAnalyticsAuthenticated } from '@/lib/analytics-auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const authed = await isAnalyticsAuthenticated();
  if (!authed) {
    return NextResponse.json({ error: '登录已过期，请重新登录后查看反馈。' }, { status: 401 });
  }

  const beforeParam = req.nextUrl.searchParams.get('before');
  const beforeId = beforeParam ? Number(beforeParam) : undefined;

  const feedback = await prisma.feedbackItem.findMany({
    where: beforeId ? { id: { lt: beforeId } } : undefined,
    orderBy: { id: 'desc' },
    take: 50,
  });

  return NextResponse.json({
    items: feedback.map((item) => ({
      id: item.id,
      category: item.category,
      message: item.message,
      contact: item.contact || '',
      path: item.path,
      locale: item.locale,
      created_at: item.createdAt.toISOString(),
    })),
    has_more: feedback.length === 50,
  });
}
