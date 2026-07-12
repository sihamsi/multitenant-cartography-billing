package com.geotenant.cartography.tmsdata;

/** A real transport (eb_demande) with geolocated origin/destination + assigned carrier and price. */
public record TransportDto(
    String reference,
    String originCity,
    String originCountry,
    double originLat,
    double originLng,
    String destCity,
    String destCountry,
    double destLat,
    double destLng,
    String carrierName,
    Double carrierPrice) {}
