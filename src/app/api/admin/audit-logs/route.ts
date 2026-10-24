import { NextRequest, NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden: ADMIN role required.' }, { status: 403 });
  }

  const action = req.nextUrl.searchParams.get('action') || undefined;
  const logs = await prisma.auditLog.findMany({
    where: action ? { action } : undefined,
    orderBy: { createdAt: 'desc' },
    include: {
      actorUser: { select: { id: true, email: true, name: true, role: true } },
      targetUser: { select: { id: true, email: true, name: true, role: true } },
      invitationCode: { select: { id: true, code: true, role: true, status: true } },
    },
    take: 250,
  });

  return NextResponse.json({ logs });
}
