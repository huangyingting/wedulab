# WeduLab — Technical & API Specification

## 1. Technology Stack

- **Framework**: Next.js 15 (App Router, TypeScript)
- **Authentication**: NextAuth.js / Auth.js (`next-auth` Credentials Provider + JWT + Prisma `sessionVersion` verification)
- **ORM & Database**: Prisma ORM (`@prisma/client`), SQLite (`file:./dev.db`) for local development, PostgreSQL for production
- **3D / Simulation Engine**: Three.js r160, React 19, KaTeX, WebAudio, HTML5 Canvas, Web Workers (`public/assets/*`)
- **Password Hashing**: `bcryptjs` (cost factor 12)
- **Validation**: `zod`
- **Testing**: Vitest (unit/integration) + Playwright (end-to-end browser verification)

---

## 2. Application Routes

### 2.1 WeduLab Core & Simulation Routes
| Route | Method | Description | Access |
|-------|--------|-------------|--------|
| `/` | `GET` | WeduLab Home Catalog (34 live labs + 1 upcoming, 10 subject filters, 7 locales, changelog, feedback) | Public |
| `/labs/[slug]` | `GET` | Interactive 3D/2D Virtual Laboratory for any of the 34 lab slugs | Public |
| `/admin/analytics` | `GET` | WeduLab Traffic Analytics & Feedback Dashboard | Admin Session or Analytics Password |
| `/index.html`, `/volt-lab.html`, `/contour-lab.html`, `/atmos-lab.html`, `/earth-lab.html` | `GET` | Legacy redirects to `/`, `/labs/volt`, `/labs/contour`, `/labs/atmos`, `/labs/earth` | Public |

### 2.2 Platform Authentication, Workspace & Enterprise Admin Routes
| Route | Method | Description | Access |
|-------|--------|-------------|--------|
| `/login` | `GET` | Sign-in page with email & password | Public (redirects if signed in) |
| `/register` | `GET` | Invite-only registration page requiring a valid invitation code | Public |
| `/invite/[code]` | `GET` | Pre-filled invitation redemption landing page | Public |
| `/workspace` | `GET` | Authenticated user workspace: bookmarked labs, saved experiment notes & scenario logs | Authenticated (`ACTIVE`) |
| `/admin` | `GET` | Enterprise Admin Console (Invitations, Users & RBAC/Revocation, Audit Logs, link to `/admin/analytics`) | `ADMIN` only |
| `/admin/invitations` | `GET` | Create, filter, copy, and revoke single-use/expiring invitation codes | `ADMIN` only |
| `/admin/users` | `GET` | Manage users, change roles (`ADMIN`, `INSTRUCTOR`, `STUDENT`), revoke or restore access | `ADMIN` only |
| `/admin/audit-logs` | `GET` | Searchable, filterable security audit trail | `ADMIN` only |

---

## 3. REST API Specification

### 3.1 Original WeduLab Telemetry & Feedback APIs (`/api/v1/*`)

1. **`POST /api/v1/analytics/events`**
   - **Body**: `{ event_id?: string, visitor_id: string, path: string, referrer?: string, device?: string, language?: string, locale?: string }`
   - **Response**: `200 OK` `{ ok: true }`
   - **Behavior**: Records page view event in `AnalyticsEvent` with client IP, user-agent, country/region metadata, and timestamps.

2. **`GET /api/v1/analytics/public-stats`**
   - **Response**: `200 OK` `{ pv: number, uv: number }`
   - **Behavior**: Returns total cumulative PV and UV baseline + live recorded events.

3. **`POST /api/v1/feedback`**
   - **Body**: `{ category: "bug" | "content" | "suggestion", message: string (5..2000 chars), contact?: string (<=200 chars), path?: string, locale?: string }`
   - **Response**: `200 OK` `{ id: number }` | `400 Bad Request` | `429 Too Many Requests`

4. **`GET /api/v1/analytics/session`**, **`POST /api/v1/analytics/session`**, **`DELETE /api/v1/analytics/session`**
   - **Behavior**: Authenticates `/admin/analytics` either via an existing NextAuth `ADMIN` session or via `{ password }` matching `ADMIN_ANALYTICS_PASSWORD` or any `ACTIVE` `ADMIN` user's password in Prisma. Returns `{ today: "YYYY-MM-DD", timezone: "Asia/Shanghai" }`.

5. **`GET /api/v1/analytics/summary?from=YYYY-MM-DD&to=YYYY-MM-DD`**
   - **Response**: Returns `{ from, to, timezone, pv, uv, unique_ips, new_visitors, previous, daily, hourly, weekdays, pages, referrers, devices, depth, countries, regions, networks, country_languages, languages, locales }` matching the exact schema expected by `Analytics-DJwNSzr_.js`.

6. **`GET /api/v1/analytics/ips?from=...&to=...&page=1&size=20&sort=pv|uv|recent&q=...`**
   - **Response**: Returns `{ total, page, size, items: [{ ip, country, region, city, status, isp, asn_organization, asn, longitude, latitude, pv, uv, last_seen }] }`.

7. **`GET /api/v1/analytics/feedback?before=<id>`**
   - **Response**: Returns `{ items: [{ id, category, message, contact, path, locale, created_at }], has_more }`.

---

### 3.2 Invite-Only Auth, RBAC, Revocation & Audit APIs

1. **`GET /api/invitations/validate?code=WEDU-...`**
   - Validates whether an invitation code exists, is `PENDING`, has not expired, and has remaining uses. Returns `{ valid: boolean, role?: string, email?: string, expiresAt?: string, reason?: string }`.

2. **`POST /api/auth/register`**
   - **Body**: `{ code: string, email: string, name: string, password: string }`
   - **Validation**:
     - Verifies `code` is `PENDING`, `expiresAt > now()`, `usedCount < maxUses`.
     - If `invitation.email` is set, verifies case-insensitive match with `email`.
     - Verifies `password.length >= 8`.
   - **Atomic Transaction**:
     - Creates `User` (`status: "ACTIVE"`, `role: invitation.role`, `sessionVersion: 1`).
     - Increments `invitation.usedCount` and sets `status: "ACCEPTED"`, `acceptedAt: now()`, `acceptedByUserId: user.id` when `usedCount >= maxUses`.
     - Creates `AuditLog` (`action: "INVITE_ACCEPTED"`).

3. **`GET /api/admin/invitations` & `POST /api/admin/invitations`** (`ADMIN` only)
   - Lists all invitation codes or issues a new single-use/expiring invitation code (`WEDU-XXXX-XXXX`), logging `INVITE_CREATED`.

4. **`POST /api/admin/invitations/[id]/revoke`** (`ADMIN` only)
   - Marks a `PENDING` invitation as `REVOKED` (`revokedAt: now()`), logging `INVITE_REVOKED`.

5. **`GET /api/admin/users` & `PATCH /api/admin/users/[id]`** (`ADMIN` only)
   - Lists users or updates user `role` (`ADMIN`, `INSTRUCTOR`, `STUDENT`) or `status` (`ACTIVE`, `REVOKED`).
   - Increments `sessionVersion` on role change or revocation so active JWTs are invalidated immediately.
   - Blocks self-revocation or self-demotion (`400 Bad Request`).
   - Logs `USER_ROLE_UPDATED`, `USER_REVOKED`, or `USER_RESTORED`.

6. **`GET /api/admin/audit-logs`** (`ADMIN` only)
   - Returns paginated, filterable `AuditLog` entries with actor and target user details.

7. **`GET /api/labs/notes` & `POST /api/labs/notes` & `DELETE /api/labs/notes/[id]`** (Authenticated `ACTIVE` users)
   - CRUD for user lab experiment notes, scenario parameters, and bookmarks across all 34 labs.
