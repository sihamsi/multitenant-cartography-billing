package com.geotenant.cartography.geocoding;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.geotenant.cartography.tenant.TenantContextService;
import java.net.URI;
import java.time.Duration;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.boot.web.client.RestTemplateBuilder;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;
import org.springframework.web.util.UriComponentsBuilder;

/**
 * Shared HTTP client for all Google Maps Platform calls (geocoding, directions).
 *
 * <p>Centralizes what was previously duplicated across providers:
 * <ul>
 *   <li>a single, reused {@link RestTemplate} (instead of rebuilding one per call);</li>
 *   <li>the per-tenant {@code &channel=} billing tag;</li>
 *   <li>URI encoding and JSON parsing.</li>
 * </ul>
 */
@Component
@Slf4j
public class GoogleMapsClient {

  private final RestTemplate restTemplate;
  private final ObjectMapper objectMapper;
  private final TenantContextService tenantContextService;

  public GoogleMapsClient(
      RestTemplateBuilder restTemplateBuilder,
      ObjectMapper objectMapper,
      TenantContextService tenantContextService) {
    this.restTemplate =
        restTemplateBuilder
            .setConnectTimeout(Duration.ofSeconds(5))
            .setReadTimeout(Duration.ofSeconds(10))
            .build();
    this.objectMapper = objectMapper;
    this.tenantContextService = tenantContextService;
  }

  /**
   * Performs a GET against a Google Maps endpoint and returns the parsed JSON body.
   * Automatically appends the per-tenant {@code channel} parameter for billing tracking.
   *
   * @throws Exception on HTTP or parsing failure (callers decide how to degrade)
   */
  public JsonNode get(String baseUrl, Map<String, String> params) throws Exception {
    UriComponentsBuilder builder = UriComponentsBuilder.fromUriString(baseUrl);
    params.forEach(builder::queryParam);

    String tenantId = tenantContextService.currentTenantIdOrNull();
    if (StringUtils.isNotBlank(tenantId)) {
      builder.queryParam("channel", sanitizeChannel(tenantId));
    }

    URI uri = builder.build().encode().toUri();
    ResponseEntity<String> response = restTemplate.getForEntity(uri, String.class);
    return objectMapper.readTree(StringUtils.defaultString(response.getBody(), "{}"));
  }

  /**
   * Sanitizes a tenant ID for use as a Google Maps channel tag.
   * Keeps only lowercase alphanumeric chars, hyphens and underscores, max 50 chars.
   *
   * <p>Note: the length cap is applied on the <em>cleaned</em> string — using the original
   * length here previously caused {@link StringIndexOutOfBoundsException} when replacements
   * shortened the value (e.g. collapsing {@code --} or trimming leading/trailing {@code -}).
   */
  public static String sanitizeChannel(String tenantId) {
    String cleaned =
        tenantId
            .toLowerCase()
            .replaceAll("[^a-z0-9_-]", "-")
            .replaceAll("-{2,}", "-")
            .replaceAll("^-|-$", "");
    return cleaned.substring(0, Math.min(cleaned.length(), 50));
  }
}
