import type { UserRole, UserStatus } from '@prisma/client';
import { NextRequest, NextResponse } from 'next/server';
import { updateUserAccess } from '@/lib/admission';
import { requireAdminUser } from '@/lib/auth';

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden: ADMIN role required.' }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const body = await req.json();
    const role = body.role ? (String(body.role).toUpperCase() as UserRole) : undefined;
    const status = body.status ? (String(body.status).toUpperCase() as UserStatus) : undefined;
    const revokedReason = body.revokedReason ? String(body.revokedReason) : undefined;

    const updated = await updateUserAccess({
      targetUserId: id,
      actorUserId: admin.id,
      role,
      status,
      revokedReason,
    });

    return NextResponse.json({
      ok: true,
      user: {
        id: updated.id,
        email: updated.email,
        name: updated.name,
        role: updated.role,
        status: updated.status,
        sessionVersion: updated.sessionVersion,
        revokedAt: updated.revokedAt,
        revokedReason: updated.revokedReason,
      },
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '更新用户权限失败。' },
      { status: 400 }
    );
  }
}
