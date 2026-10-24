import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { bootstrapAdminAccount } from '../src/lib/admission';
import { prisma } from '../src/lib/prisma';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3456';

async function cleanupE2E(prefix: string) {
  await prisma.auditLog.deleteMany({
    where: {
      OR: [
        { summary: { contains: prefix } },
        { actorUser: { email: { startsWith: prefix } } },
        { targetUser: { email: { startsWith: prefix } } },
      ],
    },
  });
  await prisma.labNote.deleteMany({
    where: { user: { email: { startsWith: prefix } } },
  });
  await prisma.invitationCode.deleteMany({
    where: {
      OR: [
        { createdByUser: { email: { startsWith: prefix } } },
        { acceptedByUser: { email: { startsWith: prefix } } },
      ],
    },
  });
  await prisma.user.deleteMany({
    where: { email: { startsWith: prefix } },
  });
}

async function runE2ETests() {
  console.log(`=== Running WeduLab Playwright E2E Suite against ${BASE_URL} ===`);
  const testPrefix = `e2e-${Date.now()}`;
  const adminEmail = `${testPrefix}-admin@wedulab.local`;
  const adminPassword = 'AdminE2E!Password2026';
  const teacherEmail = `${testPrefix}-teacher@wedulab.local`;
  const teacherPassword = 'TeacherE2E!Password2026';

  const browser = await chromium.launch({
    headless: true,
  });

  try {
    // 1. Verify Zero HTTP Bootstrap Admin Endpoints
    const bootRes1 = await fetch(`${BASE_URL}/api/bootstrap`, { method: 'POST' });
    const bootRes2 = await fetch(`${BASE_URL}/api/admin/bootstrap`, { method: 'POST' });
    assert.equal(bootRes1.status, 404, '/api/bootstrap must not exist');
    assert.equal(bootRes2.status, 404, '/api/admin/bootstrap must not exist');
    console.log('✓ 1. Confirmed zero HTTP bootstrap endpoints exist (CLI-only bootstrap enforced)');

    // 2. Verify Home Page Catalog, Subject Filters, Progressive Disclosure, i18n, Changelog & Feedback
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('https://fonts.googleapis.com/**', (r) => r.abort());
    await context.route('https://fonts.gstatic.com/**', (r) => r.abort());
    const page = await context.newPage();

    const pageErrors: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto(BASE_URL, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.brand', { timeout: 15000 });

    // Check Platform Dock is visible
    await page.waitForSelector('[data-testid="platform-dock"]');

    // Check 7 subject filter buttons (全部, 物理, 地理, 生物, 化学, 数学, 历史)
    const chipCount = await page.locator('nav.filters button.chip').count();
    assert.equal(chipCount, 7, 'Should render 7 subject filter buttons');

    // Check initial 12 cards and progressive disclosure ("展开更多" -> 35 cards)
    const initialCards = await page.locator('section.grid .card').count();
    assert.equal(initialCards, 12, 'Should initially display 12 lab cards');

    await page.locator('.tools-more button').click();
    const expandedCards = await page.locator('section.grid .card').count();
    assert.equal(expandedCards, 35, 'Expanding should display all 35 lab cards (34 live + 1 soon)');

    // Check Changelog modal
    await page.locator('button.changelog-open').click();
    await page.waitForSelector('aside.changelog[role="dialog"]');
    await page.locator('button.changelog-close').click();

    // Check Feedback modal validation (< 5 trimmed chars triggers p.feedback-error) and valid submission
    await page.locator('button.feedback-trigger').click();
    await page.waitForSelector('dialog.feedback-dialog[open]');
    await page.locator('dialog.feedback-dialog textarea[name="message"]').fill('   ab   ');
    await page.locator('dialog.feedback-dialog button.feedback-submit').click();
    await page.waitForSelector('p.feedback-error[role="alert"]');

    await page
      .locator('dialog.feedback-dialog textarea[name="message"]')
      .fill(`${testPrefix} 自动化测试反馈：电路实验台小灯泡亮度渲染非常清晰！`);
    await page.locator('dialog.feedback-dialog button.feedback-submit').click();
    await page.waitForSelector('dialog.feedback-dialog div[role="status"]');
    await page.locator('dialog.feedback-dialog button.feedback-submit').click();
    console.log('✓ 2. Home catalog, 7 subject filters, progressive disclosure (12->35), Changelog & Feedback verified');

    // 3. Verify Multi-Subject 3D & 2D Interactive Labs Render Cleanly
    const sampleLabs = [
      { slug: 'volt', subject: 'Physics (2D Circuit)' },
      { slug: 'earth', subject: 'Geography (3D WebGL Globe)' },
      { slug: 'cell', subject: 'Biology (3D WebGL Cell)' },
      { slug: 'gas', subject: 'Chemistry (3D WebGL Gas Lab)' },
      { slug: 'geo', subject: 'Math (3D WebGL Solid Geometry)' },
      { slug: 'atlas', subject: 'History (2D/3D Historical Atlas)' },
    ];

    for (const lab of sampleLabs) {
      await page.goto(`${BASE_URL}/labs/${lab.slug}`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('canvas, svg', { timeout: 20000 });
      await page.waitForSelector('[data-testid="platform-dock"]');
    }
    assert.equal(pageErrors.length, 0, `Expected 0 page errors across labs, got: ${pageErrors.join('; ')}`);
    console.log('✓ 3. Representative 3D WebGL & 2D interactive labs across all 6 subjects rendered with 0 errors');

    // 4. Verify CLI Admin Bootstrap + Admin Login + Single-Use Invite Issuance + Invite Registration + Workspace Note + User Revocation
    await bootstrapAdminAccount({
      email: adminEmail,
      name: 'E2E Admin',
      password: adminPassword,
    });

    await page.goto(`${BASE_URL}/login`, { waitUntil: 'domcontentloaded' });
    await page.fill('#login-email', adminEmail);
    await page.fill('#login-password', adminPassword);
    await page.click('[data-testid="login-submit"]');
    await page.waitForURL('**/workspace', { timeout: 15000 });

    // Navigate to /admin/invitations and create a single-use INSTRUCTOR invitation code
    await page.goto(`${BASE_URL}/admin/invitations`, { waitUntil: 'domcontentloaded' });
    await page.selectOption('#invite-role', 'INSTRUCTOR');
    await page.fill('#invite-email', teacherEmail);
    await page.fill('#invite-note', `${testPrefix} instructor invite`);
    await page.click('[data-testid="create-invite-btn"]');
    await page.waitForSelector('[data-testid="created-invite-code"]');
    const inviteCode = (await page.locator('[data-testid="created-invite-code"]').textContent())?.trim() || '';
    assert.match(inviteCode, /^WEDU-[A-Z0-9]{4}-[A-Z0-9]{4}$/, 'Invite code format should match WEDU-XXXX-XXXX');
    console.log(`✓ 4a. Admin logged in and issued single-use INSTRUCTOR invite code: ${inviteCode}`);

    // Open a clean context for the invited teacher to redeem the invitation code
    const teacherContext = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const teacherPage = await teacherContext.newPage();

    await teacherPage.goto(`${BASE_URL}/invite/${inviteCode}`, { waitUntil: 'domcontentloaded' });
    await teacherPage.waitForSelector('[data-testid="invite-validation-banner"]');
    await teacherPage.fill('#register-name', '李物理老师');
    await teacherPage.fill('#register-email', teacherEmail);
    await teacherPage.fill('#register-password', teacherPassword);
    await teacherPage.click('[data-testid="register-submit"]');
    await teacherPage.waitForURL('**/workspace', { timeout: 15000 });

    // Save a lab note in /workspace
    await teacherPage.fill('#ws-note-title', '串并联电路电压规律课堂记录');
    await teacherPage.fill('#ws-note-content', '串联电路总电压等于各部分电路两端电压之和。');
    await teacherPage.click('[data-testid="workspace-save-note"]');
    await teacherPage.waitForSelector('[data-testid="workspace-note-card"]');
    console.log('✓ 4b. Invited teacher redeemed single-use code, auto-signed into /workspace, and saved a lab note');

    // Admin revokes the teacher's access in /admin/users
    await page.goto(`${BASE_URL}/admin/users`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector(`[data-testid="toggle-status-${teacherEmail}"]`);
    await page.click(`[data-testid="toggle-status-${teacherEmail}"]`);
    await page.waitForFunction(
      (email) => {
        const el = document.querySelector(`[data-testid="user-status-${email}"]`);
        return el && el.textContent?.trim() === 'REVOKED';
      },
      teacherEmail
    );

    // Teacher's next navigation to /workspace should immediately redirect to /login because session is revoked
    await teacherPage.goto(`${BASE_URL}/workspace`, { waitUntil: 'domcontentloaded' });
    await teacherPage.waitForURL('**/login**', { timeout: 15000 });

    // Teacher attempting to log in again must be rejected
    await teacherPage.fill('#login-email', teacherEmail);
    await teacherPage.fill('#login-password', teacherPassword);
    await teacherPage.click('[data-testid="login-submit"]');
    await teacherPage.waitForSelector('[data-testid="login-error"]');
    console.log('✓ 4c. Admin revoked user access; active session was immediately invalidated and re-login blocked');

    // Verify /admin/audit-logs displays the security trail
    await page.goto(`${BASE_URL}/admin/audit-logs`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('[data-testid="audit-row-USER_REVOKED"]');
    console.log('✓ 4d. Security audit logs verified at /admin/audit-logs');

    // 5. Verify /admin/analytics WeduLab Analytics Dashboard (auto-authenticated for ADMIN session)
    await page.goto(`${BASE_URL}/admin/analytics`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.aa-shell', { timeout: 15000 });
    await page.waitForSelector('#feedback-inbox');
    console.log('✓ 5. WeduLab Analytics & Feedback Inbox (/admin/analytics) verified');

    await teacherContext.close();
    await context.close();
  } finally {
    await browser.close();
    await cleanupE2E(testPrefix);
  }

  const finalUserCount = await prisma.user.count();
  console.log(`✓ E2E cleanup complete (remaining users in database: ${finalUserCount} — zero demo accounts)`);
  console.log('=== ALL PLAYWRIGHT E2E TESTS PASSED ===');
}

runE2ETests().catch((err) => {
  console.error(err);
  process.exit(1);
});
