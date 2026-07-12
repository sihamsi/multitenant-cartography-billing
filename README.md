# GeoTenant Cartography

Multi-tenant cartography platform for a TMS (Transport Management System) ecosystem: per-tenant geocoding, route planning and map layers on Google Maps, with usage-based billing per tenant.

The platform addresses a real-world multi-tenant SaaS problem: each tenant gets its own Keycloak realm, its own encrypted Google Maps API key, its own map settings — and every billable Google Maps call is logged and re-invoiced with a configurable margin.

## Repository layout

| Folder | Description | Stack |
|---|---|---|
| [`backend/`](backend/) | Multi-tenant cartography/geocoding microservice | Java 17 · Spring Boot 3 · Spring Security · JPA · Flyway · PostgreSQL |
| [`frontend/`](frontend/) | Map, route planner and billing dashboard | Vite · React 18 · TypeScript · TanStack Query · Zustand · Tailwind |

## Key features

- **Strict multitenancy** — tenant identity comes from the JWT (one Keycloak realm per tenant, PKCE on the frontend); any cross-tenant override in a payload is ignored.
- **Per-tenant secrets** — each tenant's Google Maps API key is stored encrypted; an internal HS256 issuer covers platform-admin operations.
- **Usage-based billing** — geocode / reverse-geocode / directions calls are logged per tenant, converted to EUR and re-invoiced with a configurable markup; the frontend exports PDF invoices and billing reports.
- **Per-tenant data isolation** — carrier and company locations are read from each tenant's own TMS database.
- **i18n** — French, English, Spanish, Italian, Arabic.

## Quick start

Backend (see [`backend/README.md`](backend/README.md) for env vars):

```bash
cd backend && ./gradlew bootRun
```

Frontend (see [`frontend/README.md`](frontend/README.md)):

```bash
cd frontend && cp .env.example .env && npm install && npm run dev
```
