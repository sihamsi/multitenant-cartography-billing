import { apiClient } from './client';
import type {
  AdminLoginRequest,
  AdminLoginResponse,
  BillingSummary,
  CarrierLocation,
  GeocodeRequest,
  GeocodeResult,
  MapsClientConfig,
  PartyLocation,
  PartyPoint,
  Transport,
  ReverseGeocodeRequest,
  ReverseGeocodeResult,
  RoutePolylineRequest,
  RoutePolylineResult,
  TenantMapSettings,
} from './types';

export async function getClientConfig(): Promise<MapsClientConfig> {
  const res = await apiClient.get<MapsClientConfig>('/maps/client-config');
  return res.data;
}

export async function geocodeAddress(payload: GeocodeRequest): Promise<GeocodeResult> {
  const res = await apiClient.post<GeocodeResult>('/maps/geocode-address', payload);
  return res.data;
}

export async function reverseGeocode(payload: ReverseGeocodeRequest): Promise<ReverseGeocodeResult> {
  const res = await apiClient.post<ReverseGeocodeResult>('/maps/reverse-geocode', payload);
  return res.data;
}

export async function getRoutePolyline(payload: RoutePolylineRequest): Promise<RoutePolylineResult> {
  const res = await apiClient.post<RoutePolylineResult>('/maps/route-polyline', payload);
  return res.data;
}

export async function getTenantSettings(): Promise<TenantMapSettings> {
  const res = await apiClient.get<TenantMapSettings>('/maps/tenant-settings');
  return res.data;
}

export async function updateTenantSettings(payload: Partial<TenantMapSettings>): Promise<TenantMapSettings> {
  const res = await apiClient.put<TenantMapSettings>('/maps/tenant-settings', payload);
  return res.data;
}

export async function getBillingSummary(month?: string): Promise<BillingSummary> {
  const res = await apiClient.get<BillingSummary>('/billing/summary', {
    params: month ? { month } : undefined,
  });
  return res.data;
}

export async function getAllTenantsBilling(month?: string): Promise<BillingSummary[]> {
  const res = await apiClient.get<BillingSummary[]>('/billing/all', {
    params: month ? { month } : undefined,
  });
  return res.data;
}

/** All-time (cumulative) billing total for a specific tenant — admin view. */
export async function getTenantTotalAsAdmin(tenantId: string): Promise<BillingSummary> {
  const res = await apiClient.get<BillingSummary>('/billing/total', {
    headers: { 'X-Tenant-Id': tenantId },
  });
  return res.data;
}

export async function getPartyLocations(): Promise<PartyLocation[]> {
  const res = await apiClient.get<PartyLocation[]>('/locations/parties');
  return res.data;
}

export async function getCarrierLocations(): Promise<CarrierLocation[]> {
  const res = await apiClient.get<CarrierLocation[]>('/locations/carriers');
  return res.data;
}

export async function getPartyPoints(): Promise<PartyPoint[]> {
  const res = await apiClient.get<PartyPoint[]>('/locations/party-points');
  return res.data;
}

export async function getTransports(): Promise<Transport[]> {
  const res = await apiClient.get<Transport[]>('/locations/transports');
  return res.data;
}

export async function adminLogin(payload: AdminLoginRequest): Promise<AdminLoginResponse> {
  const res = await apiClient.post<AdminLoginResponse>('/auth/admin/login', payload);
  return res.data;
}

/** Admin: fetch settings for a specific tenant (overrides X-Tenant-Id header) */
export async function getTenantSettingsAsAdmin(tenantId: string): Promise<TenantMapSettings> {
  const res = await apiClient.get<TenantMapSettings>('/maps/tenant-settings', {
    headers: { 'X-Tenant-Id': tenantId },
  });
  return res.data;
}

/** Admin: update enabled flag for a specific tenant */
export async function updateTenantEnabledAsAdmin(
  tenantId: string,
  enabled: boolean,
): Promise<TenantMapSettings> {
  const res = await apiClient.put<TenantMapSettings>(
    '/maps/tenant-settings',
    { enabled },
    { headers: { 'X-Tenant-Id': tenantId } },
  );
  return res.data;
}
