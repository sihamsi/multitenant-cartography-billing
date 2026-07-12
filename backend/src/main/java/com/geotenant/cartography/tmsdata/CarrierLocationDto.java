package com.geotenant.cartography.tmsdata;

/**
 * Represents a geographic cluster of carriers (prestataies / compagnie_role=2)
 * grouped by city, sourced from work.eb_compagnie joined with work.google_geocoding_record.
 */
public record CarrierLocationDto(
    String city,
    String countryCode,
    double latitude,
    double longitude,
    long carrierCount
) {}
