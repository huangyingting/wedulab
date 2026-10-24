import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit } from '@/lib/rate-limit';

const VALID_CATEGORIES = new Set(['bug', 'content', 'suggestion']);

export async function POST(req: NextRequest) {
  try {
    const ip =
      req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || '127.0.0.1';
    const rl = checkRateLimit(`feedback:${ip}`, 20, 60_000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: '提交过于频繁，请稍后再试。' },
        { status: 429, headers: { 'Retry-After': String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const categoryRaw = String(body.category || 'bug').trim();
    const category = VALID_CATEGORIES.has(categoryRaw) ? categoryRaw : 'bug';
    const message = String(body.message || '').trim();
    const contact = body.contact ? String(body.contact).trim().slice(0, 200) : null;
    const path = String(body.path || '/').trim().slice(0, 200);
    const locale = String(body.locale || 'zh-CN').trim().slice(0, 32);

    const charCount = Array.from(message).length;
    if (charCount < 5 || charCount > 2000) {
      return NextResponse.json(
        { error: '请至少填写 5 个字的问题描述（最多 2000 字）。' },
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
