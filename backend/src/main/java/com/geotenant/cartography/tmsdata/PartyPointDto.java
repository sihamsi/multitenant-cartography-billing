package com.geotenant.cartography.tmsdata;

/** A single geolocated party (address) from work.eb_party — used as a TR origin/destination. */
public record PartyPointDto(
    String reference,
    String company,
    String city,
    String countryCode,
    double latitude,
    double longitude) {}
