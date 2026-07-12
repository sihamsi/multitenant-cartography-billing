package com.geotenant.cartography.geocoding;

import com.fasterxml.jackson.databind.JsonNode;
import com.geotenant.cartography.api.dto.MapsGeocodeRequestDto;
import com.geotenant.cartography.api.dto.ReverseGeocodeResultDto;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class GoogleGeocodingProvider implements GeocodingProvider {

  private final GoogleMapsClient googleMapsClient;

  @Value("${app.carto.geocoding.google.api-key:}")
  private String googleApiKey;

  @Value("${app.carto.geocoding.google.base-url:https://maps.googleapis.com/maps/api/geocode/json}")
  private String baseUrl;

  @Override
  public Optional<Coordinates> geocode(MapsGeocodeRequestDto request) {
    if (StringUtils.isBlank(googleApiKey)) {
      return Optional.empty();
    }

    // Join only the non-blank parts so we never send "..., , , FR, " to Google.
    String query =
        Stream.of(
                request.addressLine(),
                request.city(),
                request.state(),
                request.zipCode(),
                request.countryCode(),
                request.company())
            .filter(StringUtils::isNotBlank)
            .collect(Collectors.joining(", "));

    try {
      JsonNode root = googleMapsClient.get(baseUrl, Map.of("address", query, "key", googleApiKey));
      JsonNode first = firstResult(root);
      if (first == null) {
        return Optional.empty();
      }
      JsonNode location = first.path("geometry").path("location");
      if (!location.has("lat") || !location.has("lng")) {
        return Optional.empty();
      }
      return Optional.of(new Coordinates(location.get("lat").asDouble(), location.get("lng").asDouble()));
    } catch (Exception e) {
      log.warn("Geocoding failed: {}", e.getMessage());
      return Optional.empty();
    }
  }

  @Override
  public Optional<ReverseGeocodeResultDto> reverseGeocode(double latitude, double longitude) {
    if (StringUtils.isBlank(googleApiKey)) {
      return Optional.empty();
    }

    try {
      JsonNode root =
          googleMapsClient.get(
              baseUrl, Map.of("latlng", latitude + "," + longitude, "key", googleApiKey));
      JsonNode first = firstResult(root);
      if (first == null) {
        return Optional.empty();
      }
      String formatted = first.path("formatted_address").asText("");
      return Optional.of(new ReverseGeocodeResultDto(true, formatted, null, null, null));
    } catch (Exception e) {
      log.warn("Reverse geocoding failed: {}", e.getMessage());
      return Optional.empty();
    }
  }

  private static JsonNode firstResult(JsonNode root) {
    JsonNode results = root.path("results");
    return results.isArray() && !results.isEmpty() ? results.get(0) : null;
  }
}
