package com.geotenant.cartography.api;

import com.geotenant.cartography.api.dto.GeocodeResultDto;
import com.geotenant.cartography.api.dto.MapsClientConfigDto;
import com.geotenant.cartography.api.dto.MapsGeocodeRequestDto;
import com.geotenant.cartography.api.dto.ReverseGeocodeRequestDto;
import com.geotenant.cartography.api.dto.ReverseGeocodeResultDto;
import com.geotenant.cartography.api.dto.RoutePolylineRequestDto;
import com.geotenant.cartography.api.dto.RoutePolylineResultDto;
import com.geotenant.cartography.api.dto.TenantMapSettingsDto;
import com.geotenant.cartography.billing.ApiCallLogService;
import com.geotenant.cartography.billing.CallType;
import com.geotenant.cartography.geocoding.CartographyGeoService;
import com.geotenant.cartography.settings.TenantMapSettingsService;
import com.geotenant.cartography.tenant.TenantContextService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/carto/v1/maps")
@RequiredArgsConstructor
public class CartographyController {

  private final TenantContextService tenantContextService;
  private final TenantMapSettingsService tenantMapSettingsService;
  private final CartographyGeoService cartographyGeoService;
  private final ApiCallLogService apiCallLogService;

  @GetMapping("/client-config")
  public MapsClientConfigDto getClientConfig() {
    String tenantId = tenantContextService.getRequiredTenantId();
    return tenantMapSettingsService.getClientConfig(tenantId);
  }

  @GetMapping("/tenant-settings")
  public TenantMapSettingsDto getTenantSettings() {
    String tenantId = tenantContextService.getRequiredTenantId();
    return tenantMapSettingsService.getTenantSettings(tenantId);
  }

  @PutMapping("/tenant-settings")
  public TenantMapSettingsDto upsertTenantSettings(@RequestBody TenantMapSettingsDto dto) {
    String tenantId = tenantContextService.getRequiredTenantId();
    return tenantMapSettingsService.upsertTenantSettings(
        tenantId,
        new TenantMapSettingsDto(tenantId, dto.enabled(), dto.googleMapsJavascriptApiKey()));
  }

  @PostMapping("/geocode-address")
  public GeocodeResultDto geocodeAddress(@RequestBody MapsGeocodeRequestDto request) {
    String tenantId = tenantContextService.getRequiredTenantId();
    long start = System.currentTimeMillis();
    CartographyGeoService.GeocodeOutcome outcome = cartographyGeoService.geocode(request);
    if (outcome.billable()) {
      apiCallLogService.log(
          tenantId, CallType.GEOCODE, outcome.result().found(), System.currentTimeMillis() - start);
    }
    return outcome.result();
  }

  @PostMapping("/reverse-geocode")
  public ReverseGeocodeResultDto reverseGeocode(@RequestBody ReverseGeocodeRequestDto request) {
    String tenantId = tenantContextService.getRequiredTenantId();
    long start = System.currentTimeMillis();
    CartographyGeoService.ReverseOutcome outcome = cartographyGeoService.reverseGeocode(request);
    if (outcome.billable()) {
      apiCallLogService.log(
          tenantId, CallType.REVERSE_GEOCODE, outcome.result().found(), System.currentTimeMillis() - start);
    }
    return outcome.result();
  }

  @PostMapping("/route-polyline")
  public RoutePolylineResultDto routePolyline(@RequestBody RoutePolylineRequestDto request) {
    String tenantId = tenantContextService.getRequiredTenantId();
    long start = System.currentTimeMillis();
    CartographyGeoService.RouteOutcome outcome = cartographyGeoService.routePolyline(request);
    if (outcome.billable()) {
      apiCallLogService.log(
          tenantId, CallType.ROUTE_POLYLINE, outcome.result().found(), System.currentTimeMillis() - start);
    }
    return outcome.result();
  }
}
