package com.geotenant.cartography.billing;

/**
 * Types of Google Maps API calls that are tracked for per-tenant billing.
 * Prices based on Google Maps Platform pricing (2025):
 *   - Geocoding:         $5.00  per 1,000 requests
 *   - Reverse Geocoding: $5.00  per 1,000 requests
 *   - Directions:        $10.00 per 1,000 requests
 */
public enum CallType {

  GEOCODE("5.00"),
  REVERSE_GEOCODE("5.00"),
  ROUTE_POLYLINE("10.00");

  private static final java.math.BigDecimal PER_THOUSAND = java.math.BigDecimal.valueOf(1000);

  /** USD cost per 1,000 calls (Google Maps Platform pricing) */
  private final java.math.BigDecimal usdPer1000;

  CallType(String usdPer1000) {
    this.usdPer1000 = new java.math.BigDecimal(usdPer1000);
  }

  /** Exact USD cost of a single call (e.g. 0.005 for geocoding). */
  public java.math.BigDecimal costPerCallUsd() {
    return usdPer1000.divide(PER_THOUSAND);
  }
}
