package com.geotenant.cartography.api;

import com.geotenant.cartography.api.dto.TenantBootstrapRequestDto;
import com.geotenant.cartography.api.dto.TenantMapSettingsDto;
import com.geotenant.cartography.settings.TenantMapSettingsService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/carto/v1/tenants")
@RequiredArgsConstructor
public class TenantBootstrapController {

  private final TenantMapSettingsService tenantMapSettingsService;

  @PostMapping("/bootstrap")
  public TenantMapSettingsDto bootstrap(@Valid @RequestBody TenantBootstrapRequestDto body) {
    return tenantMapSettingsService.bootstrapTenant(body.tenantId().trim());
  }
}
