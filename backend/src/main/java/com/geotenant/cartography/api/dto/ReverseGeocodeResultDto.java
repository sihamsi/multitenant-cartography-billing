package com.geotenant.cartography.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record ReverseGeocodeResultDto(
    boolean found,
    String address,
    String city,
    String zipCode,
    String countryCode) {

  public static ReverseGeocodeResultDto notFound() {
    return new ReverseGeocodeResultDto(false, null, null, null, null);
  }
}
