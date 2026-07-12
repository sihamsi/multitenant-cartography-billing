# GeoTenant — Tenant Cartography Service

Isolated multi-tenant cartography/geocoding microservice for a TMS (Transport Management System) ecosystem. Each tenant gets its own map settings, its own encrypted Google Maps API key, and per-usage billing of geocoding/routing calls.

## Main API

- `/api/carto/v1/maps/client-config`
- `/api/carto/v1/maps/geocode-address`
- `/api/carto/v1/maps/reverse-geocode`
- `/api/carto/v1/maps/route-polyline`
- `/api/carto/v1/maps/tenant-settings`
- `/api/carto/v1/tenants/bootstrap` (internal, API key protected)

Swagger UI: `/swagger-ui.html` — OpenAPI spec also in [`docs/openapi-carto-v1.yaml`](docs/openapi-carto-v1.yaml).

## Multitenancy model

- Tenant identity is resolved from the JWT claim (`tenantId`, `tenant_id`, or `tenant`).
- Tenant settings are strictly persisted per `tenant_id`.
- Cross-tenant override from payload is ignored; the tenant from the JWT always wins.
- Multi-issuer JWT: one Keycloak realm per tenant + an HS256 internal admin issuer.

## Billing

Every billable Google Maps call (geocode, reverse geocode, directions) is logged per tenant (`api_call_log`). A pricing module converts the Google cost to EUR and applies a configurable markup, exposing per-tenant monthly billing summaries consumed by the frontend dashboard.

## Stack

Java 17 · Spring Boot 3 · Spring Security (OAuth2 resource server, multi-issuer) · Spring Data JPA · Flyway · PostgreSQL · springdoc-openapi

## Local run

Set env vars as needed:

- `SERVER_PORT=8089`
- `DATABASE_URL=jdbc:postgresql://localhost:5433/tenant_cartography`
- `DATABASE_USERNAME=postgres`
- `DATABASE_PASSWORD=...`
- `KEYCLOAK_ISSUER_URI=http://localhost:8686/realms/master`
- `CARTO_INTERNAL_API_KEY=...`
- `CARTO_CRYPTO_SECRET=...` (32 bytes)
- `CARTO_GOOGLE_GEOCODING_API_KEY=...` (required for real geocoding/routing)

Then:

`./gradlew bootRun` (or `dev-start.bat` on Windows)

> Insecure local defaults are detected at startup by `StartupSecurityCheck`, which logs a warning when auth is enabled with default secrets.
