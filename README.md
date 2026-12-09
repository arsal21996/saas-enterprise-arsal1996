# Enterprise SaaS Management Platform

A production-minded portfolio project for managing organizational SaaS applications, software vendors, subscriptions, licenses, members, permissions, and audit history.

## Authentication and authorization foundation

Authentication is implemented in the Express API under `/api/v1/auth`. Registration creates a new organization and its first Organization Admin atomically; public requests cannot self-assign Super Admin, Manager, or Employee roles. Login requires an organization ID when a user belongs to multiple active organizations.

Access tokens are short-lived HS256 JWTs returned in the JSON response and should be held in application memory by browser clients, not local/session storage. Refresh tokens are opaque high-entropy values, persisted only as SHA-256 hashes, rotated on refresh, and revoked by family on logout, password change, account suspension, expiration, or detected reuse. The raw refresh token is delivered only in an HttpOnly, SameSite=Strict cookie scoped to `/api/v1/auth` (Secure in production). Use HTTPS in production.

Passwords use Argon2id. Password changes require the current password and invalidate refresh sessions. User status is ACTIVE or SUSPENDED. Membership roles are SUPER_ADMIN, ORGANIZATION_ADMIN, MANAGER, and EMPLOYEE. Super Admin is reserved for a trusted provisioning path and cannot be selected during open registration.

### Routes implemented

- `POST /api/v1/auth/register` — create organization and initial admin; body: `organizationName`, `organizationSlug`, `displayName`, `email`, `password`.
- `POST /api/v1/auth/login` — body: `email`, `password`, and optional `organizationId`.
- `POST /api/v1/auth/refresh` — rotates the HttpOnly refresh cookie and returns a fresh access token.
- `POST /api/v1/auth/logout` — revokes the refresh-token family and clears the cookie.
- `GET /api/v1/auth/me` — authenticated user and active organization context.
- `POST /api/v1/auth/password` — authenticated password change; body: `currentPassword`, `newPassword`.
- `GET /api/v1/organizations/:organizationId` — member-scoped organization profile.
- `GET /api/v1/organizations/:organizationId/members` — Organization Admin/Super Admin only.
- `PATCH /api/v1/admin/organizations/:organizationId/members/:userId/status` — admin-only account status update, with tenant membership validation.

Authentication middleware verifies JWT signature, issuer, audience, expiry, and role. Reusable role and organization-scope middleware guard protected routes; repositories additionally query resources using organization and member scope. Unauthorized tenant access returns 404 to avoid confirming another tenant's existence.

## Install and configure

Requirements: Node.js 20+, npm 10+, Docker Compose, PostgreSQL 16+, MongoDB 7+.

```bash
cp .env.example .env
# Set JWT_ACCESS_SECRET to a generated random value of at least 32 characters.
npm install
docker compose up -d postgres mongo
npm run db:generate
npm run db:migrate -- --name auth_foundation
npm run db:seed
```

Start the API:

```bash
npm run dev:api
```

Generate a secret with `openssl rand -base64 48`. Do not commit `.env`; configure unique secrets in deployment. Cookie-based refresh requests require the browser to send credentials (`credentials: 'include'`) and a trusted CORS origin. Access tokens should remain in memory and be sent using the `Authorization: Bearer <token>` header.

## Verify

```bash
npm run build:api
npm run test:api
```

Authorization tests exercise actual HTTP routes with signed access tokens and mocked tenant-scoped repositories. They demonstrate employee denial of the admin-only member endpoint and 404 for attempts to fetch a different organization. Token utility tests verify that raw refresh tokens differ from their stored hashes. Registration/login/rotation and DB constraints should additionally be exercised against PostgreSQL in CI using an isolated test database.

## Existing backend foundation

PostgreSQL is the relational source of truth via Prisma. MongoDB is configured for audit records. Express security middleware, request IDs, structured logging, validated environment configuration, versioned routes, health checks, and centralized errors are already established. No SaaS subscription/license business endpoints are included in this auth milestone.
