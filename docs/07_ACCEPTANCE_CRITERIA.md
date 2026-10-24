# WeduLab — Acceptance Criteria

## AC-1: Complete WeduLab Catalog & 34 Interactive Labs Parity
- **Given** an anonymous or authenticated user visits `/`,
- **When** the page loads,
- **Then** the WeduLab catalog renders the hero section, live PV/UV stats, 7-language switcher (`zh-CN`, `zh-Hant`, `ja`, `ko`, `tr`, `es`, `en`), subject filter chips (`All 35`, `Physics 8`, `Geography 5`, `Biology 6`, `Chemistry 7`, `Mathematics 6`, `History 2`), Changelog modal, Feedback dialog, and all 34 live interactive labs (plus the 35th `StarObserve` preview card).
- **And** navigating to any of the 34 `/labs/[slug]` routes loads its interactive 3D/2D canvas/SVG simulation, 3D `.glb` models, textures, shaders, and KaTeX formulas with zero missing assets or console errors.

## AC-2: Zero Demo Accounts & CLI-Only Admin Bootstrap
- **Given** a freshly migrated database,
- **When** inspecting the `User` table,
- **Then** there are **zero** pre-seeded or demo user accounts, and no HTTP endpoint exists to bootstrap an admin account.
- **When** an operator runs `npm run bootstrap:admin -- --email <email> --password <password> --name <name>`,
- **Then** an `ACTIVE` user with role `ADMIN` is created in the database and a `USER_BOOTSTRAP_ADMIN` entry is recorded in `AuditLog`.

## AC-3: Invite-Only Registration with Single-Use & Expiring Codes
- **Given** an unauthenticated visitor on `/register`,
- **When** attempting to register without an invitation code or with an invalid/expired/revoked code,
- **Then** registration is rejected with `400`/`403` and no `User` record is created.
- **Given** an `ADMIN` generates a single-use invitation code (`maxUses = 1`) for role `INSTRUCTOR` or `STUDENT`,
- **When** a new user registers with that code on `/register` or `/invite/[code]`,
- **Then** the user account is created with the invited role, the invitation transitions to `ACCEPTED` (`usedCount = 1`), and an `INVITE_ACCEPTED` audit log is written.
- **When** a second user attempts to register with the same single-use code,
- **Then** registration is rejected because the code has already been redeemed.

## AC-4: Role-Based Access Control (RBAC) & Immediate User Revocation
- **Given** a signed-in user with role `STUDENT` or `INSTRUCTOR`,
- **When** they request `/admin` or `/api/admin/*`,
- **Then** access is denied (`403 Forbidden` / redirect).
- **Given** an `ADMIN` revokes a user via `PATCH /api/admin/users/[id]` (`status: "REVOKED"`),
- **When** the revoked user makes any subsequent authenticated request or attempts to sign in,
- **Then** their `sessionVersion` / `status` check fails immediately, denying access, and a `USER_REVOKED` audit log entry is recorded.

## AC-5: Telemetry, Feedback & Analytics Dashboard (`/api/v1/*` & `/admin/analytics`)
- **Given** a user submits feedback via the global Feedback modal (`POST /api/v1/feedback`),
- **When** the message is $\ge 5$ characters,
- **Then** it is persisted in `FeedbackItem`, returns `{ id }`, and appears in `/admin/analytics` and `/api/v1/analytics/feedback`.
- **When** an `ADMIN` visits `/admin/analytics`,
- **Then** the full WeduLab analytics dashboard renders PV/UV trends, 24h/weekday charts, top pages, 10 distribution breakdowns, IP table, and feedback items.

## AC-6: Dual Database Support & Deployment Configuration
- **Given** local development environment (`DATABASE_URL="file:./dev.db"`),
- **Then** Prisma runs seamlessly against SQLite (`prisma/schema.prisma`).
- **Given** production deployment (`prisma/schema.postgres.prisma`, `Dockerfile`, `docker-compose.yml`),
- **Then** the application builds and runs cleanly with PostgreSQL.
