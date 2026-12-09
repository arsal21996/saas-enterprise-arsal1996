-- Durable buffer for MongoDB audit delivery. The business event is queued in PostgreSQL,
-- then delivered idempotently to MongoDB by the audit outbox worker.
CREATE TABLE "audit_outbox" (
  "id" UUID NOT NULL,
  "event_id" UUID NOT NULL,
  "organization_id" UUID NOT NULL,
  "payload" JSONB NOT NULL,
  "attempts" INTEGER NOT NULL DEFAULT 0,
  "last_error" VARCHAR(500),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "delivered_at" TIMESTAMPTZ(6),
  CONSTRAINT "audit_outbox_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "audit_outbox_event_id_key" UNIQUE ("event_id"),
  CONSTRAINT "audit_outbox_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations"("id") ON DELETE CASCADE ON UPDATE CASCADE
);
CREATE INDEX "audit_outbox_delivered_at_created_at_idx" ON "audit_outbox"("delivered_at", "created_at");
