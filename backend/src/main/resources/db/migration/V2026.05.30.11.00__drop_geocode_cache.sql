-- Geocoding cache removed (feature dropped to keep the service simple).
-- Forward-only and idempotent: safe whether or not the table was ever created.
DROP TABLE IF EXISTS geocode_cache;
