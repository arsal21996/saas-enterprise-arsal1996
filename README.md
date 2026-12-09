# Enterprise SaaS Management Platform

A production-minded portfolio project for managing organizational SaaS applications, software vendors, subscriptions, licenses, members, permissions, and audit history.

## Backend foundation

The backend is a standalone Express 5 + TypeScript application in `apps/api`. PostgreSQL stores relational identity/organization data through Prisma. MongoDB is configured for append-oriented audit events. The initial API surface is deliberately limited to a real database-aware health check at `GET /api/v1/health`; business modules are scaffolding until implemented.

### Architecture

```text
HTTP request → Express security/logging middleware → /api/v1 module route
             → controller → service → repository → PostgreSQL / MongoDB
             → centralized error handler
```

The `health` module demonstrates the route/controller/service/repository separation and checks both live database connections. Mongo audit documents use an organization-scoped timestamp index and an idempotency-friendly unique event ID. The PostgreSQL schema starts with organizations, users, and memberships; no fake application, subscription, or authentication endpoints are exposed.

## Requirements

- Node.js 20 or newer and npm 10 or newer
- Docker with Docker Compose plugin, or externally managed PostgreSQL 16+ and MongoDB 7+

## Install and configure

From the repository root:

```bash
cp .env.example .env
npm install
```

Review `.env` and replace local-only credentials/secrets before any shared or deployed environment. The API validates required settings on startup. Configuration includes API host/port, log level, allowed CORS origins, PostgreSQL URL, MongoDB URI/database, and seed organization values. Do not commit `.env`.

Start local databases:

```bash
docker compose up -d postgres mongo
```

Generate Prisma Client, apply the initial development migration, and seed an idempotent development organization:

```bash
npm run db:generate
npm run db:migrate -- --name init
npm run db:seed
```

For deployment/CI after migrations are committed, use `npm run db:deploy` rather than `migrate dev`.

Start the API:

```bash
npm run dev:api
```

Health endpoint:

```bash
curl -i http://127.0.0.1:4000/api/v1/health
```

It returns `200` with both dependency statuses up, or `503` when PostgreSQL or MongoDB cannot be reached. The process refuses to start if either database connection cannot be established.

## Verify

```bash
npm run build:api
npm run test:api
```

Health integration tests use mocked repository connectivity and do not require a live database. For an actual service smoke check, start both Compose databases and call the health endpoint as above.

## Migrations and schema

The Prisma schema is `apps/api/prisma/schema.prisma`. Create a new migration during development with:

```bash
npm run db:migrate -- --name describe_change
```

The seed command uses `SEED_ORGANIZATION_NAME` and `SEED_ORGANIZATION_SLUG` and is safe to rerun. It does not create user accounts or credentials.

## Security and operational notes

- Helmet, explicit CORS allowlisting, JSON body limits, and rate limiting are enabled.
- Request IDs are validated/generated and included in responses and structured Pino logs. Authorization and cookie headers are redacted.
- Centralized errors return stable codes and avoid leaking stack traces or database details.
- Health only reports dependency up/down state, not connection strings or internal error text.
- PostgreSQL models establish organization membership foundations. Tenant-owned repositories must require organization context; add row-level security and cross-tenant integration tests before introducing business endpoints.
- MongoDB audit writes are configured but there is intentionally no public audit endpoint. A transactional outbox should be added before business mutations so PostgreSQL changes and Mongo audit delivery can be reconciled safely.

## Current scope

Implemented: backend runtime, validated config, database lifecycle, Prisma schema/migration workflow, idempotent organization seed, Mongo audit repository/index setup, middleware, versioned database-aware health endpoint, and health tests.

Not yet implemented: JWT login/refresh flows, role management, SaaS CRUD, subscription/license workflows, outbox worker, or frontend. Those should arrive as independently tested milestones; no endpoint advertises unfinished functionality.
