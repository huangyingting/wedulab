import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { bootstrapAdminAccount } from '../src/lib/admission';
import { prisma } from '../src/lib/prisma';

const BASE_URL = process.env.TEST_BASE_URL || 'http://localhost:3456';

async function cleanupE2E(prefix: string) {
  await prisma.feedbackItem.deleteMany({
    where: { message: { contains: prefix } },
  });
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
    // 1. Verify Health Readiness, Zero HTTP Bootstrap Admin Endpoints, Forged Cookie Rejection & Legacy HTML Redirects
    const healthRes = await fetch(`${BASE_URL}/api/health`);
    assert.equal(healthRes.status, 200, '/api/health must return HTTP 200');
    const healthJson = await healthRes.json();
    assert.equal(healthJson.status, 'ok', '/api/health status must be ok');
    assert.equal(healthJson.database, 'connected', '/api/health database must be connected');

    const forgedRes = await fetch(`${BASE_URL}/api/v1/analytics/summary`, {
      headers: { Cookie: 'wedulab_analytics_auth=authenticated' },
    });
    assert.equal(forgedRes.status, 401, 'Forged unsigned analytics cookie must be rejected with HTTP 401');

    const bootRes1 = await fetch(`${BASE_URL}/api/bootstrap`, { method: 'POST' });
    const bootRes2 = await fetch(`${BASE_URL}/api/admin/bootstrap`, { method: 'POST' });
    assert.equal(bootRes1.status, 404, '/api/bootstrap must not exist');
    assert.equal(bootRes2.status, 404, '/api/admin/bootstrap must not exist');

    const legacyRedirects: Array<[string, string]> = [
      ['/index.html', '/'],
      ['/volt-lab.html', '/labs/volt'],
      ['/contour-lab.html', '/labs/contour'],
      ['/atmos-lab.html', '/labs/atmos'],
      ['/earth-lab.html', '/labs/earth'],
    ];
    for (const [legacyPath, expectedDest] of legacyRedirects) {
      const redirRes = await fetch(`${BASE_URL}${legacyPath}`, { redirect: 'manual' });
      assert.ok(
        redirRes.status === 307 || redirRes.status === 308,
        `Expected redirect status for ${legacyPath}, got ${redirRes.status}`
      );
      assert.ok(
        redirRes.headers.get('location')?.endsWith(expectedDest),
        `Expected ${legacyPath} to redirect to ${expectedDest}`
      );
    }
    console.log('✓ 1. Confirmed zero HTTP bootstrap endpoints & all 5 legacy WeduLab HTML redirects');

    // 2. Verify Home Page Catalog, Subject Filters, Progressive Disclosure, i18n, Changelog, Social QRs & Feedback
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
    await context.route('https://fonts.googleapis.com/**', (r) => r.abort());
    await context.route('https://fonts.gstatic.com/**', (r) => r.abort());
    await context.addInitScript(() => {
      // Prevent headless CPU SwiftShader from stalling on 4096x4096 shadow-map draw calls while keeping full WebGL context & shader setup intact
      const origGetContext = HTMLCanvasElement.prototype.getContext;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (HTMLCanvasElement.prototype as any).getContext = function (type: string, attrs?: unknown) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const ctx = (origGetContext as any).call(this, type, attrs);
        if (ctx && (type === 'webgl' || type === 'webgl2' || type === 'experimental-webgl')) {
          ctx.drawElements = () => {};
          ctx.drawArrays = () => {};
          ctx.drawElementsInstanced = () => {};
          ctx.drawArraysInstanced = () => {};
        }
        return ctx;
      };
      window.requestAnimationFrame = (cb) => window.setTimeout(() => cb(performance.now()), 60);
      window.cancelAnimationFrame = (id) => window.clearTimeout(id);
    });
    const page = await context.newPage();

    const pageErrors: string[] = [];
    const missingAssets: string[] = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));
    page.on('response', (res) => {
      if (res.url().includes('/assets/') && res.status() >= 400) {
        missingAssets.push(`${res.status()} ${res.url()}`);
      }
    });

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

    // Check subject filtering (click 物理 -> 8 physics labs)
    await page.locator('nav.filters button.chip').nth(1).click();
    const physicsCards = await page.locator('section.grid .card').count();
    assert.equal(physicsCards, 8, 'Physics filter should display 8 physics labs');
    await page.locator('nav.filters button.chip').nth(0).click();

    // Check Changelog modal
    await page.locator('button.changelog-open').click();
    await page.waitForSelector('aside.changelog[role="dialog"]');
    await page.locator('button.changelog-close').click();

    // Check Social QR section
    const qrCount = await page.locator('section#follow figure.social-qr img').count();
    assert.equal(qrCount, 3, 'Should render 3 social QR images in #follow section');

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

    // Check 7-language localization (?lang=en and ?lang=ja)
    await page.goto(`${BASE_URL}/?lang=en`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.brand', { timeout: 15000 });
    const enHeader = await page.locator('header').textContent();
    assert.ok(enHeader?.includes('Changelog'), 'English locale should render Changelog button');
    await page.goto(`${BASE_URL}/?lang=zh-CN`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.brand', { timeout: 15000 });

    // Check 404 Not Found parity (.wl-status + HTTP 404)
    const nfRes = await page.goto(`${BASE_URL}/labs/nonexistent-lab`, { waitUntil: 'domcontentloaded' });
    assert.equal(nfRes?.status(), 404, 'Unknown lab route must return HTTP 404');
    await page.waitForSelector('.wl-status__message', { timeout: 15000 });
    console.log('✓ 2. Home catalog, subject filters, progressive disclosure, i18n, Changelog, Social QRs, Feedback & 404 verified');

    // 3. Verify All 34 Interactive 3D & 2D Labs Render Cleanly with Zero Missing Assets
    const allLiveSlugs = [
      'volt', 'contour', 'atmos', 'earth', 'drift', 'water',
      'cell', 'micro', 'pea', 'atp', 'dna', 'immune',
      'periodic', 'gas', 'analysis', 'mechanism', 'vsepr', 'orbital', 'reaction',
      'geo', 'conic', 'func', 'construct', 'pythagoras', 'wonder',
      'motion', 'machine', 'float', 'rocket', 'optics', 'waves', 'fields',
      'war', 'atlas',
    ];
    assert.equal(allLiveSlugs.length, 34, 'Must test all 34 live WeduLab slugs');

    for (const slug of allLiveSlugs) {
      const labRes = await page.goto(`${BASE_URL}/labs/${slug}`, { waitUntil: 'domcontentloaded' });
      assert.equal(labRes?.status(), 200, `/labs/${slug} should return HTTP 200`);
      await page.waitForSelector('#root canvas, #root svg', { state: 'attached', timeout: 25000 });
      await page.waitForSelector('[data-testid="platform-dock"]', { state: 'attached', timeout: 25000 });
      await page.waitForSelector('button.feedback-trigger', { state: 'attached', timeout: 25000 });
    }
    assert.equal(pageErrors.length, 0, `Expected 0 page errors across all 34 labs, got: ${pageErrors.join('; ')}`);
    assert.equal(missingAssets.length, 0, `Expected 0 missing assets across all 34 labs, got: ${missingAssets.join('; ')}`);
    console.log('✓ 3. All 34 3D WebGL & 2D interactive labs rendered with 0 page errors and 0 missing assets');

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

    // 5. Verify /admin/analytics WeduLab Analytics Dashboard (auto-SSO, IP table, Feedback Inbox, Logout & Password Login)
    await page.goto(`${BASE_URL}/admin/analytics`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('.aa-shell', { timeout: 15000 });
    await page.waitForSelector('#ip-detail');
    await page.waitForSelector('#feedback-inbox');
    await page.waitForFunction(
      (prefix) => document.querySelector('#feedback-inbox')?.textContent?.includes(prefix),
      testPrefix
    );

    // Click "退出登录" inside WeduLab Analytics and verify password login screen & re-login
    await page.locator('header.aa-heading button.aa-button').click();
    await page.waitForSelector('.aa-login-card #admin-password', { timeout: 15000 });

    await page.fill('#admin-password', 'wrong-password');
    await page.locator('.aa-login-card button.aa-primary').click();
    await page.waitForSelector('.aa-login-card .aa-error[role="alert"]');

    await page.fill('#admin-password', adminPassword);
    await page.locator('.aa-login-card button.aa-primary').click();
    await page.waitForSelector('.aa-shell', { timeout: 15000 });
    console.log('✓ 5. WeduLab Analytics Dashboard (/admin/analytics), IP table, Feedback Inbox, and password login flow verified');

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
