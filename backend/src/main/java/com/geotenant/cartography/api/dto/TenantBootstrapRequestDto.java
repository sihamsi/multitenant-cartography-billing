package com.geotenant.cartography.api.dto;

import jakarta.validation.constraints.NotBlank;

public record TenantBootstrapRequestDto(
    @NotBlank String tenantId) {}
