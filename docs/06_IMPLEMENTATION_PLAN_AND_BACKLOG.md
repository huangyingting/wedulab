# WeduLab — Implementation Plan & Task Backlog

## 1. Phased Implementation Plan

### Phase 1: Exploration, Asset Capture & Reverse Engineering (Completed)
- [x] Probe `https://wedulab.com/` and extract catalog, router, i18n, and API contracts.
- [x] Download all 592 static assets (`83` JS bundles/workers, `37` CSS files, `29` `.glb` 3D models, `129` `.webp`/`.png`/`.jpg`/`.hdr` textures, `1` `.bin` dataset, `313` fonts).
- [x] Run Playwright exploration across Desktop (`1440×900`), Tablet (`768×1024`), and Mobile (`390×844`) viewports, plus all 34 `/labs/[slug]` routes, capturing 45 screenshots and JSON metadata.

### Phase 2: Architecture, Product & Technical Documentation (Completed)
- [x] `docs/01_EXPLORATION_COVERAGE_AND_SCENARIOS.md`
- [x] `docs/02_ADR.md`
- [x] `docs/03_PRD.md`
- [x] `docs/04_TECHNICAL_SPECIFICATION.md`
- [x] `docs/05_ARCHITECTURE_AND_DATA_MODEL.md`
- [x] `docs/06_IMPLEMENTATION_PLAN_AND_BACKLOG.md`
- [x] `docs/07_ACCEPTANCE_CRITERIA.md`
- [x] `docs/08_FEATURE_PARITY_MATRIX.md`

### Phase 3: Next.js + Prisma + NextAuth Scaffolding & Database Setup
- [ ] Initialize `package.json`, `tsconfig.json`, `next.config.mjs`, and copy all 592 WeduLab assets into `public/assets/*` and `public/favicon.svg`.
- [ ] Author `prisma/schema.prisma` (SQLite local dev) and `prisma/schema.postgres.prisma` (PostgreSQL production).
- [ ] Generate initial SQLite migration in `prisma/migrations/` and Prisma client.
- [ ] Implement `scripts/bootstrap-admin.ts` (`npm run bootstrap:admin`) with zero demo user accounts and zero HTTP bootstrap endpoints.

### Phase 4: Invite-Only Authentication, RBAC, Revocation & Audit Logging
- [ ] Implement NextAuth configuration (`src/lib/auth.ts`) with Credentials provider, `bcrypt` verification, and `sessionVersion` + `status === "ACTIVE"` checks.
- [ ] Implement invitation code generator/validator (`src/lib/invitations.ts`) and audit logger (`src/lib/audit.ts`).
- [ ] Build API routes:
  - `/api/auth/[...nextauth]`
  - `/api/invitations/validate`
  - `/api/auth/register`
  - `/api/admin/invitations` & `/api/admin/invitations/[id]/revoke`
  - `/api/admin/users` & `/api/admin/users/[id]`
  - `/api/admin/audit-logs`
  - `/api/labs/notes` & `/api/labs/notes/[id]`
- [ ] Build UI pages:
  - `/login` (Clean, modern dark UI matching WeduLab aesthetic)
  - `/register` & `/invite/[code]` (Invite-only registration with live code validation badge)
  - `/workspace` (Saved lab experiment notes, bookmarks, and quick-launch across all 34 labs)
  - `/admin` (`Invitations`, `Users & RBAC`, `Audit Logs`, and `Analytics` management)

### Phase 5: WeduLab 34-Lab Host, Telemetry APIs & Platform Dock Integration
- [ ] Implement WeduLab backend APIs (`/api/v1/analytics/events`, `/api/v1/analytics/public-stats`, `/api/v1/analytics/session`, `/api/v1/analytics/summary`, `/api/v1/analytics/ips`, `/api/v1/analytics/feedback`, `/api/v1/feedback`).
- [ ] Mount the WeduLab SPA host on `/`, `/labs/[slug]`, and `/admin/analytics` with full support for all 34 labs, 7 locales, and legacy HTML redirects.
- [ ] Add the non-intrusive floating **WeduLab Platform Dock** (`src/components/PlatformDock.tsx`) on `/` and `/labs/[slug]` so users can sign in, save lab experiment notes for the current lab, or jump to `/workspace` and `/admin`.

### Phase 6: Automated Verification & Playwright E2E Testing
- [ ] Run unit/integration tests for invitation lifecycle, single-use/expiration enforcement, RBAC, revocation, and CLI bootstrap.
- [ ] Run Playwright E2E tests against the running Next.js application verifying:
  - Zero demo accounts prior to CLI bootstrap
  - `npm run bootstrap:admin` creates the admin account and logs `USER_BOOTSTRAP_ADMIN`
  - Admin login, single-use invitation creation, and invitation revocation
  - Invite-only registration with valid code, rejection of reused/expired/revoked codes
  - User revocation immediately invalidating access
  - Rendering and interaction of WeduLab Home catalog, 7-locale switcher, feedback submission, `/admin/analytics`, and interactive 3D/2D labs (`/labs/volt`, `/labs/rocket`, `/labs/contour`, `/labs/cell`, `/labs/periodic`, `/labs/geo`, `/labs/war`, etc.).
