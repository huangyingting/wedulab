import type { UserRole } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { createInvitationCode } from '@/lib/admission';
import { requireAdminUser } from '@/lib/auth';
import { prisma } from '@/lib/prisma';

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden: ADMIN role required.' }, { status: 403 });
  }

  const invitations = await prisma.invitationCode.findMany({
    orderBy: { createdAt: 'desc' },
    include: {
      createdByUser: { select: { id: true, email: true, name: true } },
      acceptedByUser: { select: { id: true, email: true, name: true } },
    },
    take: 200,
  });

  const now = Date.now();
  const normalized = invitations.map((inv) => ({
    ...inv,
    effectiveStatus:
      inv.status === 'PENDING' && inv.expiresAt.getTime() <= now ? 'EXPIRED' : inv.status,
  }));

  return NextResponse.json({ invitations: normalized });
}

export async function POST(req: NextRequest) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden: ADMIN role required.' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const roleRaw = String(body.role || 'STUDENT').toUpperCase();
    const role: UserRole =
      roleRaw === 'ADMIN' || roleRaw === 'INSTRUCTOR' ? (roleRaw as UserRole) : 'STUDENT';
    const email = body.email ? String(body.email).trim().toLowerCase() : null;
    const note = body.note ? String(body.note).trim() : null;
    const maxUses = Number(body.maxUses || 1);
    const expiresInHours = Number(body.expiresInHours || 168);

    const invitation = await createInvitationCode({
      createdByUserId: admin.id,
      role,
      email,
      note,
      maxUses,
      expiresInHours,
    });

    return NextResponse.json({ ok: true, invitation }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '创建邀请码失败。' },
      { status: 400 }
    );
  }
}
