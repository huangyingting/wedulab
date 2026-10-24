# WeduLab (教学工具集) — Interactive 3D/2D Teaching Laboratory Platform

Production-ready implementation of **WeduLab (教学工具集 · 交互式教学实验平台)** featuring **all 34 interactive 3D/2D virtual laboratories** across Physics, Geography, Biology, Chemistry, Mathematics, and History in 7 locales (`zh-CN`, `zh-Hant`, `ja`, `ko`, `tr`, `es`, `en`), paired with enterprise **NextAuth.js authentication**, **Prisma ORM (SQLite for local dev, PostgreSQL for production)**, **invite-only registration** (single-use & expiring invitation codes), **role-based access control (`ADMIN`, `INSTRUCTOR`, `STUDENT`)**, **immediate user revocation**, **immutable audit logging**, and a **CLI-only admin bootstrap script** (`npm run bootstrap:admin`) with zero demo user accounts.

---

## Quick Start (Local Development — SQLite)

```bash
# 1. Install dependencies and initialize SQLite database
npm install
npm run db:setup

# 2. Bootstrap the initial ADMIN account via CLI (no demo accounts exist by default)
npm run bootstrap:admin -- --email admin@wedulab.local --password "StrongAdminPassword123!" --name "WeduLab Admin"

# 3. Start development server
npm run dev
```

---

## Production Deployment (PostgreSQL)

```bash
export DATABASE_PROVIDER=postgresql
export DATABASE_URL="postgresql://user:password@host:5432/wedulab?schema=public"
export NEXTAUTH_SECRET="<32+ char random secret>"
export NEXTAUTH_URL="https://wedulab.example.com"

npm run db:generate:postgres
npm run db:migrate:postgres
npm run bootstrap:admin -- --email admin@wedulab.example.com --password "<strong-password>" --name "WeduLab Admin"
npm run build
npm start
```

---

## Documentation (`docs/`)

- [`docs/01_EXPLORATION_COVERAGE_AND_SCENARIOS.md`](docs/01_EXPLORATION_COVERAGE_AND_SCENARIOS.md) — Playwright exploration report, all 34 labs reverse-engineered inventory, scenarios, and screenshots.
- [`docs/02_ADR.md`](docs/02_ADR.md) — Architecture Decision Records.
- [`docs/03_PRD.md`](docs/03_PRD.md) — Product Requirements Document.
- [`docs/04_TECHNICAL_SPECIFICATION.md`](docs/04_TECHNICAL_SPECIFICATION.md) — Technical & REST API Specification.
- [`docs/05_ARCHITECTURE_AND_DATA_MODEL.md`](docs/05_ARCHITECTURE_AND_DATA_MODEL.md) — System Architecture & Prisma SQLite/PostgreSQL Data Model.
- [`docs/06_IMPLEMENTATION_PLAN_AND_BACKLOG.md`](docs/06_IMPLEMENTATION_PLAN_AND_BACKLOG.md) — Phased Implementation Plan & Task Backlog.
- [`docs/07_ACCEPTANCE_CRITERIA.md`](docs/07_ACCEPTANCE_CRITERIA.md) — Testable Acceptance Criteria.
- [`docs/08_FEATURE_PARITY_MATRIX.md`](docs/08_FEATURE_PARITY_MATRIX.md) — Feature Parity Matrix.
