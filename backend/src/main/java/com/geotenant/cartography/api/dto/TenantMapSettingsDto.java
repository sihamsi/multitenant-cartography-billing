package com.geotenant.cartography.api.dto;

public record TenantMapSettingsDto(
    String tenantId,
    boolean enabled,
    String googleMapsJavascriptApiKey) {}
