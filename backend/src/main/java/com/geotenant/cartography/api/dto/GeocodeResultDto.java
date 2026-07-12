package com.geotenant.cartography.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record GeocodeResultDto(
    boolean found,
    Double latitude,
    Double longitude) {

  public static GeocodeResultDto notFound() {
    return new GeocodeResultDto(false, null, null);
  }
}
