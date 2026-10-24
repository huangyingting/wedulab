# WeduLab — System Architecture & Data Model

## 1. High-Level Architecture Diagram

```text
+-----------------------------------------------------------------------------------+
|                               Browser / Client                                    |
|                                                                                   |
|  +-------------------------------------+  +------------------------------------+  |
|  | WeduLab 3D/2D Simulation Engine     |  | Enterprise Platform Pages & Dock   |  |
|  | - Home Catalog (/)                  |  | - Floating Platform Dock           |  |
|  | - 34 Interactive Labs (/labs/[slug])|  | - /login, /register, /invite/[code]|  |
|  | - Three.js r160 + WebGL + Workers   |  | - /workspace (Lab Notes/Bookmarks) |  |
|  | - 7 Locales (zh-CN..en) + KaTeX     |  | - /admin (Invites, Users, Audit)   |  |
|  +------------------+------------------+  +-----------------+------------------+  |
+---------------------|---------------------------------------|---------------------+
                      |                                       |
                      v                                       v
+-----------------------------------------------------------------------------------+
|                         Next.js 15 App Router Server                              |
|                                                                                   |
|  +---------------------------+  +------------------------+  +------------------+  |
|  | Static Asset Engine       |  | NextAuth + RBAC Guard  |  | Telemetry APIs   |  |
|  | /assets/* (592 files:     |  | - Credentials Provider |  | /api/v1/analytics|  |
|  |  JS, CSS, GLB, HDR, WebP, |  | - sessionVersion check |  | /api/v1/feedback |  |
|  |  DEM, .bin, KaTeX fonts)  |  | - Invite-Only Register |  |                  |  |
|  +---------------------------+  +-----------+------------+  +--------+---------+  |
|                                             |                        |            |
|                                             +-----------+------------+            |
|                                                         |                         |
|                                                         v                         |
|                                             +------------------------+            |
|                                             | Prisma ORM Client      |            |
|                                             +-----------+------------+            |
+---------------------------------------------------------|-------------------------+
                                                          |
                            +-----------------------------+-----------------------------+
                            |                                                           |
                            v                                                           v
          +-----------------------------------+                       +-----------------------------------+
          | Local Dev: SQLite (file:./dev.db) |                       | Production: PostgreSQL            |
          | (prisma/schema.prisma)            |                       | (prisma/schema.postgres.prisma)   |
          +-----------------------------------+                       +-----------------------------------+
```

---

## 2. Prisma Data Model (`prisma/schema.prisma` & `prisma/schema.postgres.prisma`)

### 2.1 Core Entities

1. **`User`**
   - `id`: `String @id @default(cuid())`
   - `email`: `String @unique`
   - `name`: `String`
   - `passwordHash`: `String`
   - `role`: `String @default("STUDENT")` (`ADMIN` | `INSTRUCTOR` | `STUDENT`)
   - `status`: `String @default("ACTIVE")` (`ACTIVE` | `REVOKED`)
   - `sessionVersion`: `Int @default(1)`
   - `revokedAt`: `DateTime?`
   - `revokedReason`: `String?`
   - `lastLoginAt`: `DateTime?`
   - `createdAt`: `DateTime @default(now())`
   - `updatedAt`: `DateTime @updatedAt`

2. **`InvitationCode`**
   - `id`: `String @id @default(cuid())`
   - `code`: `String @unique` (normalized human-readable code, e.g., `WEDU-8F3A-9C2D`)
   - `tokenHash`: `String @unique` (SHA-256 digest of normalized code)
   - `email`: `String?` (optional email restriction)
   - `role`: `String @default("STUDENT")` (`ADMIN` | `INSTRUCTOR` | `STUDENT`)
   - `status`: `String @default("PENDING")` (`PENDING` | `ACCEPTED` | `REVOKED` | `EXPIRED`)
   - `maxUses`: `Int @default(1)`
   - `usedCount`: `Int @default(0)`
   - `note`: `String?`
   - `expiresAt`: `DateTime`
   - `acceptedAt`: `DateTime?`
   - `revokedAt`: `DateTime?`
   - `createdById`: `String` -> `User.id`
   - `acceptedByUserId`: `String?` -> `User.id`
   - `createdAt`: `DateTime @default(now())`
   - `updatedAt`: `DateTime @updatedAt`

3. **`AuditLog`**
   - `id`: `String @id @default(cuid())`
   - `action`: `String` (`USER_BOOTSTRAP_ADMIN`, `AUTH_LOGIN_SUCCESS`, `AUTH_LOGIN_FAILED`, `INVITE_CREATED`, `INVITE_REVOKED`, `INVITE_ACCEPTED`, `USER_ROLE_UPDATED`, `USER_REVOKED`, `USER_RESTORED`)
   - `actorId`: `String?` -> `User.id`
   - `targetUserId`: `String?` -> `User.id`
   - `invitationId`: `String?` -> `InvitationCode.id`
   - `ipAddress`: `String?`
   - `userAgent`: `String?`
   - `metadata`: `String?` (JSON string)
   - `createdAt`: `DateTime @default(now())`

4. **`AnalyticsEvent`**
   - `id`: `String @id @default(cuid())`
   - `eventId`: `String?`
   - `visitorId`: `String`
   - `path`: `String`
   - `referrer`: `String?`
   - `device`: `String @default("desktop")`
   - `language`: `String @default("zh-CN")`
   - `locale`: `String @default("zh-CN")`
   - `ipAddress`: `String @default("127.0.0.1")`
   - `country`: `String @default("CN")`
   - `region`: `String @default("Beijing")`
   - `city`: `String @default("Beijing")`
   - `isp`: `String @default("China Telecom")`
   - `createdAt`: `DateTime @default(now())`

5. **`FeedbackItem`**
   - `id`: `Int @id @default(autoincrement())`
   - `category`: `String` (`bug` | `content` | `suggestion`)
   - `message`: `String`
   - `contact`: `String?`
   - `path`: `String @default("/")`
   - `locale`: `String @default("zh-CN")`
   - `userId`: `String?` -> `User.id`
   - `createdAt`: `DateTime @default(now())`

6. **`LabNote`**
   - `id`: `String @id @default(cuid())`
   - `userId`: `String` -> `User.id`
   - `labSlug`: `String` (e.g., `volt`, `rocket`, `cell`)
   - `title`: `String`
   - `content`: `String`
   - `scenarioState`: `String?` (JSON string of experiment parameters)
   - `isBookmarked`: `Boolean @default(true)`
   - `createdAt`: `DateTime @default(now())`
   - `updatedAt`: `DateTime @updatedAt`

---

## 3. Security & Zero-Demo-Account Invariants

- **Zero Demo Accounts**: Neither migrations nor runtime initialization create any default/demo users.
- **CLI-Only Admin Bootstrap**: `npm run bootstrap:admin` is the sole mechanism to provision the first `ADMIN` account.
- **Immediate Revocation Enforcement**: Every authenticated API call and server page load queries `User.status` and `User.sessionVersion` to guarantee immediate termination of revoked sessions.
