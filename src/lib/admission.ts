import { createHash, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import type { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import { prisma as defaultPrisma } from './prisma';

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (!storedHash || !storedHash.startsWith('scrypt:')) return false;
  const parts = storedHash.split(':');
  if (parts.length !== 3) return false;
  const [, salt, hexDigest] = parts;
  const expected = Buffer.from(hexDigest, 'hex');
  const actual = scryptSync(password, salt, SCRYPT_KEYLEN);
  if (expected.length !== actual.length) return false;
  return timingSafeEqual(expected, actual);
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/\s+/g, '');
}

export function hashInviteCode(code: string): string {
  return createHash('sha256').update(normalizeInviteCode(code)).digest('hex');
}

export function generateInviteCodeString(): string {
  const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  const bytes = randomBytes(8);
  let part1 = '';
  let part2 = '';
  for (let i = 0; i < 4; i++) {
    part1 += alphabet[bytes[i] % alphabet.length];
    part2 += alphabet[bytes[i + 4] % alphabet.length];
  }
  return `WEDU-${part1}-${part2}`;
}

export async function recordAuditLog(
  params: {
    action: string;
    summary: string;
    actorUserId?: string | null;
    targetUserId?: string | null;
    invitationCodeId?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    metadata?: Record<string, unknown>;
  },
  db: PrismaClient = defaultPrisma
) {
  return db.auditLog.create({
    data: {
      action: params.action,
      summary: params.summary,
      actorUserId: params.actorUserId ?? null,
      targetUserId: params.targetUserId ?? null,
      invitationCodeId: params.invitationCodeId ?? null,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
      metadataJson: params.metadata ? JSON.stringify(params.metadata) : null,
    },
  });
}

export async function bootstrapAdminAccount(
  input: { email: string; password: string; name?: string },
  db: PrismaClient = defaultPrisma
) {
  const normalizedEmail = input.email.trim().toLowerCase();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('A valid administrator email address is required.');
  }
  if (!input.password || input.password.length < 8) {
    throw new Error('Administrator password must be at least 8 characters.');
  }
  const displayName = (input.name || 'WeduLab Admin').trim();
  const passwordHash = hashPassword(input.password);

  const existing = await db.user.findUnique({ where: { email: normalizedEmail } });
  const admin = existing
    ? await db.user.update({
        where: { id: existing.id },
        data: {
          name: displayName,
          passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          revokedAt: null,
          revokedReason: null,
          sessionVersion: { increment: 1 },
        },
      })
    : await db.user.create({
        data: {
          email: normalizedEmail,
          name: displayName,
          passwordHash,
          role: 'ADMIN',
          status: 'ACTIVE',
          sessionVersion: 1,
        },
      });

  await recordAuditLog(
    {
      action: 'USER_BOOTSTRAP_ADMIN',
      summary: `Bootstrapped administrator account ${admin.email} via CLI`,
      actorUserId: admin.id,
      targetUserId: admin.id,
      metadata: { email: admin.email, role: admin.role, updatedExisting: Boolean(existing) },
    },
    db
  );

  return admin;
}

export async function authenticateCredentials(
  input: { email: string; password: string; ipAddress?: string; userAgent?: string },
  db: PrismaClient = defaultPrisma
) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const user = await db.user.findUnique({ where: { email: normalizedEmail } });

  if (!user || !verifyPassword(input.password, user.passwordHash)) {
    await recordAuditLog(
      {
        action: 'AUTH_LOGIN_FAILED',
        summary: `Failed sign-in attempt for ${normalizedEmail}`,
        targetUserId: user?.id ?? null,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        metadata: { email: normalizedEmail, reason: 'INVALID_CREDENTIALS' },
      },
      db
    );
    throw new Error('邮箱或密码错误。');
  }

  if (user.status !== 'ACTIVE') {
    await recordAuditLog(
      {
        action: 'AUTH_LOGIN_FAILED',
        summary: `Blocked sign-in for revoked account ${normalizedEmail}`,
        actorUserId: user.id,
        targetUserId: user.id,
        ipAddress: input.ipAddress,
        userAgent: input.userAgent,
        metadata: { email: normalizedEmail, reason: 'ACCOUNT_REVOKED' },
      },
      db
    );
    throw new Error('该账号已被撤销访问权限，请联系管理员。');
  }

  const updated = await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  await recordAuditLog(
    {
      action: 'AUTH_LOGIN_SUCCESS',
      summary: `User ${updated.email} (${updated.role}) signed in`,
      actorUserId: updated.id,
      targetUserId: updated.id,
      ipAddress: input.ipAddress,
      userAgent: input.userAgent,
    },
    db
  );

  return updated;
}

export async function createInvitationCode(
  input: {
    createdByUserId: string;
    role?: UserRole;
    email?: string | null;
    note?: string | null;
    maxUses?: number;
    expiresInHours?: number;
  },
  db: PrismaClient = defaultPrisma
) {
  const code = generateInviteCodeString();
  const tokenHash = hashInviteCode(code);
  const role: UserRole = input.role || 'STUDENT';
  const maxUses = Math.max(1, Math.min(100, Number(input.maxUses) || 1));
  const expiresInHours = Math.max(1, Math.min(24 * 365, Number(input.expiresInHours) || 24 * 7));
  const expiresAt = new Date(Date.now() + expiresInHours * 3600 * 1000);
  const boundEmail = input.email ? input.email.trim().toLowerCase() : null;

  const invite = await db.invitationCode.create({
    data: {
      code,
      tokenHash,
      role,
      email: boundEmail,
      note: input.note?.trim() || null,
      maxUses,
      usedCount: 0,
      status: 'PENDING',
      expiresAt,
      createdByUserId: input.createdByUserId,
    },
  });

  await recordAuditLog(
    {
      action: 'INVITE_CREATED',
      summary: `Created invitation code ${invite.code} (role: ${invite.role}, maxUses: ${invite.maxUses})`,
      actorUserId: input.createdByUserId,
      invitationCodeId: invite.id,
      metadata: {
        code: invite.code,
        role: invite.role,
        email: invite.email,
        maxUses: invite.maxUses,
        expiresAt: invite.expiresAt.toISOString(),
      },
    },
    db
  );

  return invite;
}

export async function validateInvitationCode(
  rawCode: string,
  candidateEmail?: string,
  db: PrismaClient = defaultPrisma
) {
  const normalized = normalizeInviteCode(rawCode || '');
  if (!normalized) {
    return { valid: false as const, reason: '请输入邀请码。' };
  }
  const tokenHash = hashInviteCode(normalized);
  const invite = await db.invitationCode.findFirst({
    where: {
      OR: [{ tokenHash }, { code: normalized }],
    },
  });

  if (!invite) {
    return { valid: false as const, reason: '邀请码不存在或格式无效。' };
  }
  if (invite.status === 'REVOKED' || invite.revokedAt) {
    return { valid: false as const, reason: '该邀请码已被管理员撤销。' };
  }
  if (invite.status === 'ACCEPTED' || invite.usedCount >= invite.maxUses) {
    return { valid: false as const, reason: '该邀请码已被使用完毕（单次有效）。' };
  }
  if (invite.status === 'EXPIRED' || invite.expiresAt.getTime() <= Date.now()) {
    return { valid: false as const, reason: '该邀请码已过期。' };
  }
  if (
    invite.email &&
    candidateEmail &&
    invite.email.toLowerCase() !== candidateEmail.trim().toLowerCase()
  ) {
    return { valid: false as const, reason: `该邀请码仅限绑定邮箱 ${invite.email} 使用。` };
  }

  return {
    valid: true as const,
    invitation: invite,
  };
}

export async function redeemInvitationAndRegister(
  input: {
    code: string;
    email: string;
    name: string;
    password: string;
    ipAddress?: string;
    userAgent?: string;
  },
  db: PrismaClient = defaultPrisma
) {
  const normalizedEmail = input.email.trim().toLowerCase();
  const displayName = input.name.trim();
  if (!normalizedEmail || !normalizedEmail.includes('@')) {
    throw new Error('请输入有效的邮箱地址。');
  }
  if (!displayName || displayName.length < 2) {
    throw new Error('请输入至少 2 个字符的姓名或昵称。');
  }
  if (!input.password || input.password.length < 8) {
    throw new Error('密码长度至少需要 8 位字符。');
  }

  const check = await validateInvitationCode(input.code, normalizedEmail, db);
  if (!check.valid) {
    throw new Error(check.reason);
  }

  const existingUser = await db.user.findUnique({ where: { email: normalizedEmail } });
  if (existingUser) {
    throw new Error('该邮箱已注册账号，请直接登录。');
  }

  const passwordHash = hashPassword(input.password);
  const now = new Date();

  return db.$transaction(async (tx) => {
    const freshInvite = await tx.invitationCode.findUnique({
      where: { id: check.invitation.id },
    });
    if (
      !freshInvite ||
      freshInvite.status !== 'PENDING' ||
      freshInvite.revokedAt ||
      freshInvite.expiresAt.getTime() <= now.getTime() ||
      freshInvite.usedCount >= freshInvite.maxUses
    ) {
      throw new Error('该邀请码已失效或已被使用。');
    }
    if (freshInvite.email && freshInvite.email.toLowerCase() !== normalizedEmail) {
      throw new Error(`该邀请码仅限绑定邮箱 ${freshInvite.email} 使用。`);
    }

    const nextUsedCount = freshInvite.usedCount + 1;
    const nextStatus = nextUsedCount >= freshInvite.maxUses ? 'ACCEPTED' : 'PENDING';

    const user = await tx.user.create({
      data: {
        email: normalizedEmail,
        name: displayName,
        passwordHash,
        role: freshInvite.role,
        status: 'ACTIVE',
        sessionVersion: 1,
      },
    });

    await tx.invitationCode.update({
      where: { id: freshInvite.id },
      data: {
        usedCount: nextUsedCount,
        status: nextStatus,
        acceptedAt: now,
        acceptedByUserId: user.id,
      },
    });

    await tx.auditLog.create({
      data: {
        action: 'INVITE_ACCEPTED',
        summary: `User ${user.email} registered using invitation ${freshInvite.code} as ${user.role}`,
        actorUserId: user.id,
        targetUserId: user.id,
        invitationCodeId: freshInvite.id,
        ipAddress: input.ipAddress ?? null,
        userAgent: input.userAgent ?? null,
        metadataJson: JSON.stringify({
          code: freshInvite.code,
          role: user.role,
          usedCount: nextUsedCount,
          maxUses: freshInvite.maxUses,
        }),
      },
    });

    return user;
  });
}

export async function revokeInvitationCode(
  input: { invitationId: string; actorUserId: string },
  db: PrismaClient = defaultPrisma
) {
  const invite = await db.invitationCode.findUnique({ where: { id: input.invitationId } });
  if (!invite) {
    throw new Error('邀请码不存在。');
  }
  const updated = await db.invitationCode.update({
    where: { id: invite.id },
    data: {
      status: 'REVOKED',
      revokedAt: new Date(),
    },
  });

  await recordAuditLog(
    {
      action: 'INVITE_REVOKED',
      summary: `Revoked invitation code ${updated.code}`,
      actorUserId: input.actorUserId,
      invitationCodeId: updated.id,
      metadata: { code: updated.code },
    },
    db
  );

  return updated;
}

export async function updateUserAccess(
  input: {
    targetUserId: string;
    actorUserId: string;
    role?: UserRole;
    status?: UserStatus;
    revokedReason?: string;
  },
  db: PrismaClient = defaultPrisma
) {
  if (input.targetUserId === input.actorUserId) {
    if (input.status === 'REVOKED') {
      throw new Error('不能撤销当前登录管理员自身的账号权限。');
    }
    if (input.role && input.role !== 'ADMIN') {
      throw new Error('不能降级当前登录管理员自身的角色。');
    }
  }

  const target = await db.user.findUnique({ where: { id: input.targetUserId } });
  if (!target) {
    throw new Error('目标用户不存在。');
  }

  const nextRole = input.role ?? target.role;
  const nextStatus = input.status ?? target.status;

  const updated = await db.user.update({
    where: { id: target.id },
    data: {
      role: nextRole,
      status: nextStatus,
      revokedAt: nextStatus === 'REVOKED' ? new Date() : null,
      revokedReason: nextStatus === 'REVOKED' ? input.revokedReason || 'Revoked by administrator' : null,
      sessionVersion: { increment: 1 },
    },
  });

  const action =
    input.status === 'REVOKED'
      ? 'USER_REVOKED'
      : input.status === 'ACTIVE' && target.status === 'REVOKED'
        ? 'USER_RESTORED'
        : 'USER_ROLE_UPDATED';

  await recordAuditLog(
    {
      action,
      summary: `Updated user ${updated.email}: role=${updated.role}, status=${updated.status}`,
      actorUserId: input.actorUserId,
      targetUserId: updated.id,
      metadata: {
        previousRole: target.role,
        nextRole: updated.role,
        previousStatus: target.status,
        nextStatus: updated.status,
        revokedReason: updated.revokedReason,
      },
    },
    db
  );

  return updated;
}
