# GeoTenant — Cartography Frontend

React + TypeScript frontend for the [backend service](../backend): a multi-tenant cartography platform (geocoding, route planning, per-tenant usage billing) built on Google Maps.

## Features

- Interactive map with per-tenant carrier & company location layers
- Geocoding / reverse geocoding and route polyline planner
- Multi-tenant auth: Keycloak SSO (PKCE) for tenants, JWT login for the platform admin
- Per-tenant usage billing dashboard with PDF invoice / billing report export (jsPDF)
- i18n: French, English, Spanish, Italian, Arabic

## Stack

Vite · React 18 · TypeScript · TanStack Query · Zustand · Tailwind CSS · @react-google-maps/api · i18next · jsPDF

## Run

1. Copy `.env.example` to `.env` and set your Google Maps JavaScript API key and the API URL.
2. `npm install`
3. `npm run dev`

Default UI URL: `http://localhost:5178`

## Notes

- The frontend only calls backend endpoints under `/api/carto/v1`.
- For secured endpoints, authenticate via Keycloak (tenant) or the admin login; the JWT must carry a `tenantId` claim.
