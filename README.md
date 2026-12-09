# Business modules

The API now provides organization-scoped CRUD under `/api/v1/organizations/:organizationId/` for `employees`, `vendors`, `applications`, `subscriptions`, and `licenses`, plus organization details/update/status. Lists return `{ data, pagination }`, item operations return `{ data }`, and deletes return `204`. Lists accept `page`, `pageSize` (maximum 100), `sortBy`, `sortOrder`, `search`, and supported filters such as `status` and application `category`.

Every request requires a bearer access token and a verified organization scope. Organization Admins manage organization/employee/vendor records; Managers can manage SaaS applications, subscriptions, licenses, and assignments; members can read SaaS inventory. Employee creation attaches an already-registered active user account to the organization; it does not create passwords or send invitations. Employee deletion suspends only that organization membership. Application/vendor and subscription/application relationships are checked within the tenant. License assignments require an active tenant membership and available capacity; writes use a serializable PostgreSQL transaction.

Representative routes:

- `GET/PATCH/DELETE /api/v1/organizations/:organizationId`
- `GET/POST /api/v1/organizations/:organizationId/vendors`, and `GET/PATCH/DELETE .../vendors/:id`
- Same CRUD shape for `/applications`, `/subscriptions`, `/licenses`, and `/employees`
- `POST /api/v1/organizations/:organizationId/licenses/:id/assignments` with `{ "membershipId": "..." }`
- `DELETE /api/v1/organizations/:organizationId/licenses/:id/assignments/:assignmentId` releases an assignment

Money is represented as integer minor units with an ISO 4217 currency code. License counts are derived from active assignments; assigned seats cannot exceed total seats. Database unique constraints prevent duplicate vendor/application names within an organization. All request bodies and list parameters are schema-validated and errors use centralized error responses.

Apply schema updates locally with `npm run db:generate` followed by `npm run db:migrate -- --name business_modules`. Run `npm run build:api` and `npm run test:api` to verify.
