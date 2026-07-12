# Local E2E Smoke Checklist

## 1) Start services

- `tenant-cartography-service` on `:8089`
- `tenant-management-backend` on `:8081`
- `tms-backend` on `:8082`
- `tms-frontend` with proxy (`/api/carto/**` -> `:8089`)

## 2) Bootstrap tenant through onboarding

1. Create tenant from tenant-management UI.
2. Select TMS solution.
3. Confirm onboarding.

Expected:

- TMS init called (existing behavior).
- Cartography bootstrap called:
  - `POST /api/carto/v1/tenants/bootstrap`
  - Header `X-Internal-Api-Key` present
  - Tenant row exists in `tenant_map_settings`.

## 3) JWT tenant isolation checks

Call with token for tenant A:

- `GET /api/carto/v1/maps/client-config`
- `PUT /api/carto/v1/maps/tenant-settings`

Then call same endpoints with token for tenant B.

Expected:

- Tenant A updates never visible in tenant B.
- Tenant id from JWT is always used (payload tenant override ignored).

## 4) Frontend compatibility checks

- With feature flag OFF:
  - frontend keeps using legacy route (`/api/v1/carto-tenant/maps/...`)
- With feature flag ON:
  - frontend uses `/api/carto/v1/maps/...` (same payload contract).

## 5) Resilience checks

- Remove/blank geocoding API key.
- Ensure geocode endpoint returns graceful fallback (`found=false`) without 500.
