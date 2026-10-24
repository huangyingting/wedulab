# WeduLab — Feature Parity Matrix

| Category | Feature / Route | Original `wedulab.com` | Our Next.js Production Clone | Parity Status |
|----------|-----------------|------------------------|------------------------------|---------------|
| **Catalog & UI** | Home Catalog (`/`) with 12 initial cards (`Ct = 12`) + expand (`展开更多`) to all 35 cards | Yes | Yes | 100% Exact Parity |
| **Catalog & UI** | Animated SVG previews (`P`) for all 35 catalog items (34 live + `physics-circuit` coming soon) | Yes | Yes | 100% Exact Parity |
| **Catalog & UI** | Subject Filter Chips (`All`, `Physics`, `Geography`, `Biology`, `Chemistry`, `Mathematics`, `History`) | Yes | Yes | 100% Exact Parity |
| **Catalog & UI** | Social Follow Section (`#follow`) with 3 QR Cards (WeChat, Xiaohongshu, Douyin) | Yes | Yes | 100% Exact Parity |
| **Catalog & UI** | Author Watermark (`作者：WY`) on `/labs/*` & Native Localized 404 (`.wl-status` + HTTP 404) | Yes | Yes | 100% Exact Parity |
| **Localization** | 7 Locales (`zh-CN`, `zh-Hant`, `ja`, `ko`, `tr`, `es`, `en`) + `?lang=` + `localStorage` (`wedulab.locale`) | Yes | Yes | 100% Exact Parity |
| **Changelog** | Changelog Modal (`v2026.02.27` – `v2026.04.14`, 13 releases) | Yes | Yes | 100% Exact Parity |
| **Feedback** | Global Feedback Modal + `5–2000` Unicode char validation (`contact` max 200) + `POST /api/v1/feedback` | Yes | Yes (Prisma-backed) | 100% Exact Parity |
| **Physics Labs (8)** | `/labs/volt`, `/labs/motion`, `/labs/machine`, `/labs/float`, `/labs/rocket` (`tiles-mD6eSYEE.js` exports `default`, `levels`, `tile`), `/labs/optics`, `/labs/waves`, `/labs/fields` | Yes | Yes (Full 3D GLB/HDR/Worker) | 100% Exact Parity |
| **Geography Labs (5)** | `/labs/contour`, `/labs/atmos`, `/labs/earth`, `/labs/drift`, `/labs/water` | Yes | Yes (Full 3D DEM/Climate bin) | 100% Exact Parity |
| **Biology Labs (6)** | `/labs/cell`, `/labs/micro`, `/labs/pea`, `/labs/atp`, `/labs/dna`, `/labs/immune` | Yes | Yes (Full 3D/2D simulations) | 100% Exact Parity |
| **Chemistry Labs (7)** | `/labs/periodic`, `/labs/gas`, `/labs/analysis`, `/labs/mechanism`, `/labs/vsepr`, `/labs/orbital`, `/labs/reaction` | Yes | Yes (Full 3D/Quantum shaders) | 100% Exact Parity |
| **Mathematics Labs (6)** | `/labs/geo`, `/labs/conic`, `/labs/func`, `/labs/construct`, `/labs/pythagoras`, `/labs/wonder` | Yes | Yes (Full 3D/2D + KaTeX) | 100% Exact Parity |
| **History Labs (2)** | `/labs/war`, `/labs/atlas` | Yes | Yes (Full 3D Battle DEMs/Maps) | 100% Exact Parity |
| **Legacy Redirects** | `/index.html`, `/volt-lab.html`, `/contour-lab.html`, `/atmos-lab.html`, `/earth-lab.html` | Yes | Yes | 100% Exact Parity |
| **Analytics Dashboard** | `/admin/analytics` + `/api/v1/analytics/*` (PV/UV, previous-period `prev`, `new_visitors`, trends, `country_languages`, `depth`, IPs `from`/`to`/`sort`/`q`, feedback inbox, login/logout) | Yes | Yes (Prisma-backed + NextAuth Admin SSO + password login/logout) | 100% Parity + Enhanced |
| **Authentication** | NextAuth Credentials + JWT + Prisma `sessionVersion` | Shared password only | Full NextAuth + Prisma | Enterprise Enhancement |
| **Admission Control** | Invite-only registration (`/register`, `/invite/[code]`) with single-use & expiring codes | No | Yes (`InvitationCode` model & Admin UI) | Enterprise Enhancement |
| **RBAC & Revocation** | Roles (`ADMIN`, `INSTRUCTOR`, `STUDENT`), user revocation & restoration (`/admin/users`) | No | Yes (Immediate `sessionVersion` invalidation) | Enterprise Enhancement |
| **Audit Logging** | Immutable `AuditLog` for auth, invite, role, and revocation events (`/admin/audit-logs`) | No | Yes | Enterprise Enhancement |
| **Admin Bootstrap** | CLI-only `npm run bootstrap:admin` with zero demo accounts & zero HTTP bootstrap endpoints | No | Yes (`scripts/bootstrap-admin.ts`) | Enterprise Enhancement |
| **Lab Workspace** | Saved experiment notes & lab bookmarks (`/workspace` + Floating Lab Dock) | No | Yes (`LabNote` model & UI) | Enterprise Enhancement |
| **Database** | SQLite for local dev + PostgreSQL for production | Custom backend | Prisma ORM (SQLite + PostgreSQL schemas) | Enterprise Enhancement |
