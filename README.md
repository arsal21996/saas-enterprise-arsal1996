# Audit logging

Important auth and business actions are recorded as append-only audit events. The consistent event document contains `eventId`, `organizationId`, `actorUserId`, `action`, `resourceType`, `resourceId`, `occurredAt`, `requestId`, and sanitized `metadata`. Metadata is an allowlisted summary (for business updates, changed field names rather than request-body values); a recursive sanitizer also drops keys matching password, token, secret, authorization, cookie, credential, or private-key patterns.

The API exposes read-only history at `GET /api/v1/audit/organizations/:organizationId/audit-events`. Only Super Admins and Organization Admins can read it; the requester must also be authorized for that organization. Filters: `from`, `to`, `actorUserId`, `action`, `resourceType`, `resourceId`, `page`, and `pageSize` (maximum 100). There are deliberately no API methods for updating or deleting audit events.

Login, logout, registration, password change, employee create/update/deactivation, membership role changes, application, subscription, and license CRUD/assignment actions enqueue audit records. Authentication tokens, passwords, cookies, and authorization headers are never included in event metadata. MongoDB indexes support tenant/time, actor/time, action/time, and resource/time queries.

### MongoDB outage behavior

Audit events are first persisted to the PostgreSQL `audit_outbox`, then delivered asynchronously to MongoDB with an idempotent upsert keyed by `eventId`. When MongoDB is temporarily unavailable, audited API requests can still complete once the outbox insert succeeds; events remain queued, their attempt count/error summary is updated, and the worker retries on its five-second poll (Mongo driver's retry behavior also applies). Once Mongo returns, pending events are delivered without duplicates. Audit retrieval is Mongo-backed, so events still pending in the outbox may not appear in history until delivery catches up. If PostgreSQL is unavailable, the outbox cannot guarantee recording and the audited operation fails rather than silently pretending the audit was recorded. Monitor outbox backlog/oldest event and failed attempts in operations; configure retention and alerting before production.

Apply the outbox migration with `npm run db:generate` and `npm run db:migrate -- --name audit_outbox` (or `npm run db:deploy` in deployment). Run `npm run build:api` and `npm run test:api` to verify.
