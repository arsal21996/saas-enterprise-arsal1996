# Enterprise SaaS Management Platform

A production-minded portfolio project for managing organizational SaaS applications, software vendors, subscriptions, licenses, access, and audit history.

## Run frontend and backend together

Requirements: Node.js 20+, npm 10+, Docker Compose.

1. Configure the API environment and dependencies:

```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
# Set JWT_ACCESS_SECRET in .env to a unique random value: openssl rand -base64 48
npm install
docker compose up -d postgres mongo
npm run db:generate
npm run db:migrate -- --name application_schema
npm run db:seed
```

2. Start the API in one terminal:

```bash
npm run dev:api
```

3. Start Next.js in another terminal:

```bash
npm run dev:web
```

Open <http://localhost:3000>. The web app uses `NEXT_PUBLIC_API_URL` (default set in `apps/web/.env.example`) to reach the Express API at port 4000. For cookie-based refresh, keep the frontend origin in the API's `CORS_ORIGINS` allowlist. Use HTTPS and secure production secrets when deployed.

## Frontend implementation

The frontend is a separate Next.js App Router application in `apps/web`, using React and TypeScript. API calls are centralized in `src/lib/api.ts`; bearer access tokens are kept in memory only, while refresh tokens remain in the API's HttpOnly cookie. A 401 triggers one refresh attempt and retries the request; failed refresh redirects the user to login. No access or refresh token is written to browser local/session storage.

Implemented pages include login, organization registration, live dashboard, organization settings, employees, role/permission policy reference, applications, vendors, subscriptions, licenses, audit history, and user profile/password change. SaaS management pages call the backend endpoints and display API-backed loading, empty, and error states. The roles page documents the current API-enforced role policy because custom role CRUD is not an implemented backend endpoint. Dashboard metrics are derived from live organization-scoped API responses; no sample metrics are substituted. The subscription cost tile shows the raw sum of stored active contract amounts and labels it accordingly instead of annualizing different billing cycles.

## Backend endpoints and permissions

Authentication: `/api/v1/auth/{login,register,refresh,logout,me,password}`. Organization-scoped resources are under `/api/v1/organizations/:organizationId/`. Audit history is `/api/v1/audit/organizations/:organizationId/audit-events`. Authorization is always checked by the API; frontend role-aware navigation is only a usability aid.

## Build and verification

```bash
npm run build:api
npm run build:web
npm run test:api
```

Start PostgreSQL and MongoDB before launching the backend. The dashboard loads its counts and recent activity from the real API and can show a service error if the database-backed endpoints are unavailable.
