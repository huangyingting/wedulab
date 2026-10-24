import { NextRequest, NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { LIVE_WEDULAB_SLUGS } from '@/lib/labs-catalog';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const labSlug = req.nextUrl.searchParams.get('labSlug') || undefined;
  const notes = await prisma.labNote.findMany({
    where: {
      userId: user.id,
      ...(labSlug ? { labSlug } : {}),
    },
    orderBy: { updatedAt: 'desc' },
  });

  return NextResponse.json({ notes });
}

export async function POST(req: NextRequest) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const labSlug = String(body.labSlug || 'volt').trim();
    if (!LIVE_WEDULAB_SLUGS.has(labSlug)) {
      return NextResponse.json({ error: '未知的实验标识。' }, { status: 400 });
    }
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    if (!title || !content) {
      return NextResponse.json({ error: '请填写实验笔记标题与内容。' }, { status: 400 });
    }

    const note = await prisma.labNote.create({
      data: {
        userId: user.id,
        labSlug,
        title,
        content,
        scenarioJson: body.scenarioJson ? String(body.scenarioJson) : '{}',
        isBookmarked: body.isBookmarked !== false,
      },
    });

    return NextResponse.json({ ok: true, note }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '保存实验笔记失败。' },
      { status: 400 }
    );
  }
}
