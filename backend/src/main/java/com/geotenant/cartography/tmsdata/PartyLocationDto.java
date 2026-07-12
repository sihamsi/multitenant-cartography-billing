package com.geotenant.cartography.tmsdata;

public record PartyLocationDto(
    String reference,
    String company,
    String city,
    String countryCode,
    String zipCode,
    Double latitude,
    Double longitude,
    long partyCount
) {}
