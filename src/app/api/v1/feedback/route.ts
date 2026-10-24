import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const VALID_CATEGORIES = new Set(['bug', 'content', 'suggestion']);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const categoryRaw = String(body.category || 'bug').trim();
    const category = VALID_CATEGORIES.has(categoryRaw) ? categoryRaw : 'bug';
    const message = String(body.message || '').trim();
    const contact = body.contact ? String(body.contact).trim().slice(0, 80) : null;
    const path = String(body.path || '/').trim().slice(0, 200);
    const locale = String(body.locale || 'zh-CN').trim().slice(0, 32);

    if (message.length < 5 || message.length > 500) {
      return NextResponse.json(
        { error: '请至少写 5 个字，方便定位问题（最多 500 字）。' },
        { status: 400 }
      );
    }

    const item = await prisma.feedbackItem.create({
      data: {
        category,
        message,
        contact,
        path,
        locale,
      },
    });

    return NextResponse.json(
      {
        ok: true,
        id: item.id,
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ error: '提交反馈失败，请稍后重试。' }, { status: 400 });
  }
}
