-- Repair migration: ensures api_call_log exists in case V15 was recorded
-- in flyway_schema_history but the table was not actually created.
-- Safe to run multiple times (IF NOT EXISTS).

CREATE TABLE IF NOT EXISTS api_call_log
(
    id               BIGSERIAL PRIMARY KEY,
    tenant_id        VARCHAR(100)             NOT NULL,
    call_type        VARCHAR(50)              NOT NULL,
    called_at        TIMESTAMPTZ              NOT NULL DEFAULT NOW(),
    success          BOOLEAN                  NOT NULL DEFAULT TRUE,
    response_time_ms INTEGER,
    cost_units       INTEGER                  NOT NULL DEFAULT 1
);

CREATE INDEX IF NOT EXISTS idx_api_call_log_tenant_date
    ON api_call_log (tenant_id, called_at DESC);

CREATE INDEX IF NOT EXISTS idx_api_call_log_type
    ON api_call_log (call_type, called_at DESC);

COMMENT ON TABLE api_call_log IS
    'Tracks every Google Maps API call per tenant for usage-based billing (GeoTenant plan)';
