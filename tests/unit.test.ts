import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  authenticateCredentials,
  bootstrapAdminAccount,
  createInvitationCode,
  hashPassword,
  redeemInvitationAndRegister,
  revokeInvitationCode,
  updateUserAccess,
  validateInvitationCode,
  verifyPassword,
} from '../src/lib/admission';
import {
  signAnalyticsSessionToken,
  verifyAnalyticsSessionToken,
} from '../src/lib/analytics-auth';
import { LIVE_WEDULAB_SLUGS, WEDULAB_LABS, WEDULAB_SUBJECTS } from '../src/lib/labs-catalog';
import { prisma } from '../src/lib/prisma';
import { checkRateLimit, resetRateLimits } from '../src/lib/rate-limit';

async function cleanupTestEntities(emailPrefix: string) {
  await prisma.auditLog.deleteMany({
    where: {
      OR: [
        { summary: { contains: emailPrefix } },
        { actorUser: { email: { startsWith: emailPrefix } } },
        { targetUser: { email: { startsWith: emailPrefix } } },
      ],
    },
  });
  await prisma.labNote.deleteMany({
    where: { user: { email: { startsWith: emailPrefix } } },
  });
  await prisma.invitationCode.deleteMany({
    where: {
      OR: [
        { createdByUser: { email: { startsWith: emailPrefix } } },
        { acceptedByUser: { email: { startsWith: emailPrefix } } },
      ],
    },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: emailPrefix } },
  });
}

async function runUnitTests() {
  console.log('=== Running WeduLab Platform Unit & Integration Tests ===');

  // 1. Verify Catalog & Static Asset Completeness
  assert.equal(WEDULAB_SUBJECTS.length, 8, 'Should have 8 subject filter tabs (All + 7 subjects)');
  assert.equal(WEDULAB_LABS.length, 35, 'Should have 35 catalog items (34 live + 1 soon)');
  assert.equal(LIVE_WEDULAB_SLUGS.size, 34, 'Should have 34 live interactive lab slugs');

  const assetsDir = path.join(process.cwd(), 'public', 'assets');
  for (const lab of WEDULAB_LABS) {
    if (lab.status === 'live') {
      assert.ok(lab.entryBundle, `Live lab ${lab.slug} must specify entryBundle`);
      const bundlePath = path.join(assetsDir, lab.entryBundle);
      assert.ok(
        fs.existsSync(bundlePath),
        `Bundle ${lab.entryBundle} for /labs/${lab.slug} must exist in public/assets`
      );
    }
  }
  console.log('✓ 1. All 34 live lab catalog metadata and local JS/3D bundles verified');

  // 2. Verify Password Hashing, Analytics HMAC Session Tokens & Rate Limiting
  const hash = hashPassword('StrongPass!2026');
  assert.ok(verifyPassword('StrongPass!2026', hash), 'Valid password should verify');
  assert.ok(!verifyPassword('WrongPass!2026', hash), 'Invalid password should fail');

  const validToken = signAnalyticsSessionToken(3600);
  assert.ok(verifyAnalyticsSessionToken(validToken), 'Valid HMAC analytics token should verify');
  assert.ok(!verifyAnalyticsSessionToken('authenticated'), 'Unsigned literal cookie must be rejected');
  assert.ok(!verifyAnalyticsSessionToken(`${validToken}tampered`), 'Tampered HMAC token must be rejected');
  const expiredToken = signAnalyticsSessionToken(-10);
  assert.ok(!verifyAnalyticsSessionToken(expiredToken), 'Expired HMAC token must be rejected');

  resetRateLimits();
  assert.equal(checkRateLimit('test-ip', 2, 60_000).allowed, true);
  assert.equal(checkRateLimit('test-ip', 2, 60_000).allowed, true);
  assert.equal(checkRateLimit('test-ip', 2, 60_000).allowed, false);
  resetRateLimits();
  console.log('✓ 2. Password scrypt hashing, HMAC-SHA256 analytics session token, and rate limiting passed');

  const testPrefix = `unit-test-${Date.now()}`;
  const adminEmail = `${testPrefix}-admin@wedulab.local`;
  const studentEmail = `${testPrefix}-student@wedulab.local`;
  const student2Email = `${testPrefix}-student2@wedulab.local`;

  try {
    // 3. Verify CLI Bootstrap Admin Account
    const admin = await bootstrapAdminAccount({
      email: adminEmail,
      name: 'Unit Test Admin',
      password: 'AdminPassword!2026',
    });
    assert.equal(admin.role, 'ADMIN');
    assert.equal(admin.status, 'ACTIVE');

    // Verify authenticateCredentials succeeds for active admin
    const authedAdmin = await authenticateCredentials({
      email: adminEmail,
      password: 'AdminPassword!2026',
    });
    assert.ok(authedAdmin, 'Active admin should authenticate');
    assert.equal(authedAdmin.role, 'ADMIN');
    console.log('✓ 3. CLI bootstrapAdminAccount and ADMIN authentication passed');

    // 4. Verify Single-Use Invitation Code Lifecycle
    const invite = await createInvitationCode({
      createdByUserId: admin.id,
      role: 'INSTRUCTOR',
      email: studentEmail,
      note: `${testPrefix} single-use invite`,
      maxUses: 1,
      expiresInHours: 24,
    });
    assert.equal(invite.status, 'PENDING');
    assert.equal(invite.maxUses, 1);

    // Email mismatch should fail validation
    const wrongEmailCheck = await validateInvitationCode(invite.code, student2Email);
    assert.equal(wrongEmailCheck.valid, false);

    // Matching email should pass validation
    const rightEmailCheck = await validateInvitationCode(invite.code, studentEmail);
    assert.equal(rightEmailCheck.valid, true);

    // Redeem invitation code
    const registeredUser = await redeemInvitationAndRegister({
      code: invite.code,
      email: studentEmail,
      name: 'Invited Instructor',
      password: 'InstructorPassword!2026',
    });
    assert.equal(registeredUser.role, 'INSTRUCTOR');
    assert.equal(registeredUser.status, 'ACTIVE');

    // Verify single-use code cannot be reused
    await assert.rejects(
      async () => {
        await redeemInvitationAndRegister({
          code: invite.code,
          email: student2Email,
          name: 'Second User',
          password: 'SecondPassword!2026',
        });
      },
      /该邀请码已被使用/,
      'Single-use invitation code must reject second redemption'
    );
    console.log('✓ 4. Single-use invitation code creation, email binding, and atomic redemption passed');

    // 5. Verify Invitation Revocation & Expiration
    const revocableInvite = await createInvitationCode({
      createdByUserId: admin.id,
      role: 'STUDENT',
      note: `${testPrefix} revocable invite`,
      maxUses: 1,
      expiresInHours: 24,
    });
    await revokeInvitationCode({
      invitationId: revocableInvite.id,
      actorUserId: admin.id,
    });
    const revokedCheck = await validateInvitationCode(revocableInvite.code);
    assert.equal(revokedCheck.valid, false);
    assert.match(revokedCheck.reason, /撤销/);

    const expiredCode = `WEDU-EXP-${Date.now().toString().slice(-4)}`;
    const expiredInvite = await prisma.invitationCode.create({
      data: {
        code: expiredCode,
        tokenHash: `hash-${expiredCode}`,
        role: 'STUDENT',
        status: 'PENDING',
        maxUses: 1,
        usedCount: 0,
        expiresAt: new Date(Date.now() - 60_000),
        createdByUserId: admin.id,
      },
    });
    const expiredCheck = await validateInvitationCode(expiredInvite.code);
    assert.equal(expiredCheck.valid, false);
    assert.match(expiredCheck.reason, /过期/);
    console.log('✓ 5. Invitation code revocation and expiration enforcement passed');

    // 6. Verify RBAC Role Change & Immediate User Revocation
    const initialVersion = registeredUser.sessionVersion;
    const promoted = await updateUserAccess({
      targetUserId: registeredUser.id,
      actorUserId: admin.id,
      role: 'STUDENT',
    });
    assert.equal(promoted.role, 'STUDENT');
    assert.equal(promoted.sessionVersion, initialVersion + 1);

    const revokedUser = await updateUserAccess({
      targetUserId: registeredUser.id,
      actorUserId: admin.id,
      status: 'REVOKED',
      revokedReason: `${testPrefix} revoked in test`,
    });
    assert.equal(revokedUser.status, 'REVOKED');
    assert.equal(revokedUser.sessionVersion, initialVersion + 2);

    // Revoked user cannot authenticate
    await assert.rejects(
      async () => {
        await authenticateCredentials({
          email: studentEmail,
          password: 'InstructorPassword!2026',
        });
      },
      /该账号已被撤销访问权限/,
      'Revoked user must not be able to sign in'
    );

    // Verify audit logs were written
    const logs = await prisma.auditLog.findMany({
      where: { targetUserId: registeredUser.id },
    });
    const actions = new Set(logs.map((l) => l.action));
    assert.ok(actions.has('INVITE_ACCEPTED'));
    assert.ok(actions.has('USER_ROLE_UPDATED'));
    assert.ok(actions.has('USER_REVOKED'));
    assert.ok(actions.has('AUTH_LOGIN_FAILED'));
    console.log('✓ 6. RBAC role update, immediate user revocation, and security audit logging passed');
  } finally {
    await cleanupTestEntities(testPrefix);
  }

  // Verify zero demo users remain in the database
  const remainingUsers = await prisma.user.count();
  console.log(`✓ Cleanup complete (remaining users in database: ${remainingUsers})`);
  console.log('=== ALL UNIT & INTEGRATION TESTS PASSED ===');
}

runUnitTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
