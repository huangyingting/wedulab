import { NextRequest, NextResponse } from 'next/server';
import { revokeInvitationCode } from '@/lib/admission';
import { requireAdminUser } from '@/lib/auth';

export async function POST(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden: ADMIN role required.' }, { status: 403 });
  }

  try {
    const { id } = await context.params;
    const updated = await revokeInvitationCode({
      invitationId: id,
      actorUserId: admin.id,
    });
    return NextResponse.json({ ok: true, invitation: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : '撤销邀请码失败。' },
      { status: 400 }
    );
  }
}
