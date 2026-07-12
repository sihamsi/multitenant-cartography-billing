package com.geotenant.cartography.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record MapsGeocodeRequestDto(
    String city,
    String state,
    String zipCode,
    String countryCode,
    String addressLine,
    String company) {}
