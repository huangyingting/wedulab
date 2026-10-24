import { NextResponse } from 'next/server';
import { requireAdminUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden: ADMIN role required.' }, { status: 403 });
  }

  const users = await prisma.user.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      email: true,
      name: true,
      role: true,
      status: true,
      sessionVersion: true,
      revokedAt: true,
      revokedReason: true,
      lastLoginAt: true,
      createdAt: true,
      _count: {
        select: {
          labNotes: true,
          createdInviteCodes: true,
        },
      },
    },
  });

  return NextResponse.json({ users });
}
