# WeduLab (教学工具集) — Product Requirements Document (PRD)

## 1. Product Vision & Overview

**WeduLab (教学工具集 · 交互式教学实验平台)** is an interactive 3D/2D virtual laboratory platform covering **34 live experiments across 6 core disciplines** (Physics, Geography, Biology, Chemistry, Mathematics, and History) with **7-language localization** (`zh-CN`, `zh-Hant`, `ja`, `ko`, `tr`, `es`, `en`).

This production implementation replicates 100% of WeduLab's interactive 3D/2D laboratories, catalog, localization, feedback system, and analytics dashboard while adding enterprise-grade **invite-only admission**, **NextAuth authentication**, **role-based access control (RBAC)**, **immediate user revocation**, **immutable audit logging**, **saved lab experiment notes/bookmarks**, and a **CLI-only admin bootstrap workflow** with zero demo user accounts.

---

## 2. Target User Personas

1. **System Administrator (`ADMIN`)**:
   - Provisioned initially via `npm run bootstrap:admin` CLI script.
   - Creates, inspects, and revokes single-use or multi-use expiring invitation codes (`/admin/invitations`).
   - Manages user roles (`ADMIN`, `INSTRUCTOR`, `STUDENT`), suspends/revokes or restores accounts (`/admin/users`), and reviews security audit logs (`/admin/audit-logs`).
   - Monitors real-time PV/UV analytics, geographic/device distributions, and user feedback submissions (`/admin/analytics`).
2. **Instructor / Teacher (`INSTRUCTOR`)**:
   - Registers via an `INSTRUCTOR` invitation code.
   - Uses all 34 interactive 3D/2D virtual labs for classroom projection and live demonstration.
   - Saves custom lab teaching notes, scenario presets, and bookmarks in `/workspace`.
3. **Student (`STUDENT`)**:
   - Registers via a `STUDENT` invitation code.
   - Explores all 34 interactive labs, conducts virtual experiments, records lab observations/notes in `/workspace`, and submits feedback.
4. **Public / Anonymous Visitor**:
   - Browses the WeduLab catalog (`/`), filters by subject, switches between 7 locales, launches interactive labs (`/labs/[slug]`), views the changelog, and submits feedback.

---

## 3. Functional Requirements

### FR-1: Interactive Virtual Lab Catalog (`/`)
- Display hero header with live PV/UV telemetry badge, subject filter chips (`All 35`, `Physics 8`, `Geography 5`, `Biology 6`, `Chemistry 7`, `Mathematics 6`, `History 2`), and progressive disclosure (9 initial featured cards + expand button for all 35 cards).
- Each card renders an animated SVG preview, discipline badge, localized title, description, topic tags, and launch link.
- Provide Changelog modal (`v2026.02.27` – `v2026.04.14`), Social QR modal/cards, and global Feedback dialog.

### FR-2: All 34 Interactive 3D/2D Virtual Laboratories (`/labs/[slug]`)
- Serve all 34 labs with full Three.js WebGL 3D models (`.glb`), PBR/HDR/DEM textures, Web Workers (`field.worker-DHOaPODl.js`), KaTeX math rendering, and interactive controls:
  - **Physics (8)**: `volt`, `motion`, `machine`, `float`, `rocket`, `optics`, `waves`, `fields`
  - **Geography (5)**: `contour`, `atmos`, `earth`, `drift`, `water`
  - **Biology (6)**: `cell`, `micro`, `pea`, `atp`, `dna`, `immune`
  - **Chemistry (7)**: `periodic`, `gas`, `analysis`, `mechanism`, `vsepr`, `orbital`, `reaction`
  - **Mathematics (6)**: `geo`, `conic`, `func`, `construct`, `pythagoras`, `wonder`
  - **History (2)**: `war`, `atlas`

### FR-3: Invite-Only Registration & Single-Use/Expiring Invitation Codes
- Public registration without an invitation code is strictly rejected (`403` / validation error).
- Admins issue invitation codes specifying:
  - Target role (`ADMIN`, `INSTRUCTOR`, `STUDENT`)
  - Optional bound email address
  - Expiration window (e.g., 24 hours, 7 days, 30 days)
  - Max uses (`1` by default for single-use codes)
  - Optional note/label
- Users redeem an invitation via `/register?code=...` or `/invite/[code]`.
- Redeeming a single-use code marks it `ACCEPTED` and prevents any subsequent reuse.
- Admins can revoke any `PENDING` invitation code immediately.

### FR-4: Role-Based Access Control (RBAC) & Immediate User Revocation
- Roles: `ADMIN`, `INSTRUCTOR`, `STUDENT`.
- Account statuses: `ACTIVE`, `REVOKED`.
- Revoking a user sets `status = "REVOKED"`, records `revokedAt` and `revokedReason`, increments `sessionVersion`, and immediately blocks the user from authenticated endpoints and sessions.
- Admins cannot revoke or demote their own active account (`SELF_PROTECTION`).

### FR-5: Immutable Security Audit Logging
- Every security-sensitive operation (`USER_BOOTSTRAP_ADMIN`, `AUTH_LOGIN_SUCCESS`, `AUTH_LOGIN_FAILED`, `INVITE_CREATED`, `INVITE_REVOKED`, `INVITE_ACCEPTED`, `USER_ROLE_UPDATED`, `USER_REVOKED`, `USER_RESTORED`) writes a structured `AuditLog` record with actor, target, action, IP address, user agent, and JSON metadata.

### FR-6: CLI-Only Admin Bootstrap (`npm run bootstrap:admin`) & Zero Demo Accounts
- The database ships with **zero pre-populated demo user accounts**.
- No HTTP endpoint exists for bootstrapping an admin account.
- Operators run `npm run bootstrap:admin -- --email <email> --password <password> --name <name>` to create or update the initial `ADMIN` user.

### FR-7: Lab Workspace & Experiment Notes (`/workspace` & Floating Lab Dock)
- Authenticated users can bookmark labs and save structured experiment notes / scenario observations tied to any of the 34 labs.

---

## 4. Non-Functional Requirements

- **Performance**: Static immutable caching headers (`Cache-Control: public, max-age=31536000, immutable`) for hashed `/assets/*` bundles, 3D `.glb` models, and textures.
- **Responsiveness**: Full support for mobile (`390×844`), tablet (`768×1024`), and desktop (`1440×900+`) viewports.
- **Database Portability**: Prisma ORM supporting SQLite in local development (`prisma/schema.prisma`) and PostgreSQL in production (`prisma/schema.postgres.prisma`).
