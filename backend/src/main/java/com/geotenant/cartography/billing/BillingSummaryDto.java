package com.geotenant.cartography.billing;

import java.math.BigDecimal;

/**
 * Per-tenant billing summary. All monetary fields are EUR and computed server-side
 * from a single pricing source ({@code PricingProperties}) — the frontend only displays them.
 *
 * @param googleCostEur  what GeoTenant pays Google for these calls (our cost)
 * @param tenantPriceEur what the tenant is billed (revenue) = cost × markup
 * @param marginEur      tenantPriceEur − googleCostEur (gross margin)
 */
public record BillingSummaryDto(
    String tenantId,
    String period,
    long geocodeCalls,
    long reverseGeocodeCalls,
    long routeCalls,
    long totalCalls,
    BigDecimal googleCostEur,
    BigDecimal tenantPriceEur,
    BigDecimal marginEur
) {}
