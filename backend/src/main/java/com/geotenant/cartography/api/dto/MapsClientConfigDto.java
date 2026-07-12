package com.geotenant.cartography.api.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

@JsonInclude(JsonInclude.Include.NON_NULL)
public record MapsClientConfigDto(
    String tenantId,
    boolean enabled,
    String googleMapsJavascriptApiKey) {}
