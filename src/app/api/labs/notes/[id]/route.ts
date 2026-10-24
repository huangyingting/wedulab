import { NextRequest, NextResponse } from 'next/server';
import { getActiveSessionUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getActiveSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const existing = await prisma.labNote.findUnique({ where: { id } });
  if (!existing || (existing.userId !== user.id && user.role !== 'ADMIN')) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  await prisma.labNote.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
