export interface MapsClientConfig {
  tenantId: string;
  enabled: boolean;
  googleMapsJavascriptApiKey: string;
}

export interface GeocodeRequest {
  city?: string;
  state?: string;
  zipCode?: string;
  countryCode?: string;
  addressLine?: string;
  company?: string;
}

export interface GeocodeResult {
  found: boolean;
  latitude: number | null;
  longitude: number | null;
}

export interface ReverseGeocodeRequest {
  latitude: number;
  longitude: number;
}

export interface ReverseGeocodeResult {
  found: boolean;
  countryCode: string | null;
  city: string | null;
  zipCode: string | null;
  addressLine: string | null;
}

export interface RoutePolylineRequest {
  originLatitude: number;
  originLongitude: number;
  destinationLatitude: number;
  destinationLongitude: number;
}

export interface RoutePoint {
  latitude: number;
  longitude: number;
}

export interface RoutePolylineResult {
  found: boolean;
  errorMessage: string | null;
  points: RoutePoint[];
  fallbackStraightLine: boolean;
  distanceMeters?: number | null;
  durationSeconds?: number | null;
}

/** A single geolocated party (address) from eb_party — usable as a TR origin/destination. */
export interface PartyPoint {
  reference: string | null;
  company: string | null;
  city: string | null;
  countryCode: string | null;
  latitude: number;
  longitude: number;
}

/** A real transport (eb_demande) with geolocated origin/destination + assigned carrier and price. */
export interface Transport {
  reference: string;
  originCity: string | null;
  originCountry: string | null;
  originLat: number;
  originLng: number;
  destCity: string | null;
  destCountry: string | null;
  destLat: number;
  destLng: number;
  carrierName: string | null;
  carrierPrice: number | null;
}

export interface TenantMapSettings {
  tenantId: string;
  tenantName?: string | null;
  googleMapsApiKey?: string | null;
  enabled: boolean;
}

export interface BillingSummary {
  tenantId: string;
  period: string;
  geocodeCalls: number;
  reverseGeocodeCalls: number;
  routeCalls: number;
  totalCalls: number;
  /** What GeoTenant pays Google (our cost, EUR). */
  googleCostEur: number;
  /** What the tenant is billed (revenue, EUR). */
  tenantPriceEur: number;
  /** tenantPriceEur − googleCostEur. */
  marginEur: number;
}

export interface PartyLocation {
  reference: string | null;
  company: string | null;
  city: string | null;
  countryCode: string | null;
  zipCode: string | null;
  latitude: number;
  longitude: number;
  partyCount: number;
}

export interface CarrierLocation {
  city: string;
  countryCode: string;
  latitude: number;
  longitude: number;
  carrierCount: number;
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminLoginResponse {
  token: string;
  role: string;
  email: string;
}
