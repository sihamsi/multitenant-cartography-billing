-- Shared geocoding cache: a normalized address maps to a known result.
-- Mutualized across tenants (the same address need only be paid for once to Google),
-- while billing remains per-tenant via api_call_log.
CREATE TABLE IF NOT EXISTS geocode_cache
(
    cache_key   VARCHAR(512) PRIMARY KEY,            -- normalized address (lowercased, trimmed)
    latitude    DOUBLE PRECISION         NOT NULL,
    longitude   DOUBLE PRECISION         NOT NULL,
    hit_count   BIGINT                   NOT NULL DEFAULT 0,
    created_at  TIMESTAMPTZ              NOT NULL DEFAULT NOW(),
    last_hit_at TIMESTAMPTZ
);

COMMENT ON TABLE geocode_cache IS
    'Cache of successful forward-geocoding results, keyed by normalized address. '
    'A cache hit avoids a paid Google call; only positive (found) results are stored.';

COMMENT ON COLUMN geocode_cache.cache_key IS
    'Canonical key: non-blank request parts lowercased/trimmed and joined with "|".';
