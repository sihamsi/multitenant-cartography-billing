package com.geotenant.cartography.routing;

import com.fasterxml.jackson.databind.JsonNode;
import com.geotenant.cartography.api.dto.RoutePointDto;
import com.geotenant.cartography.geocoding.GoogleMapsClient;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.StringUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
@RequiredArgsConstructor
@Slf4j
public class GoogleDirectionsProvider {

  private final GoogleMapsClient googleMapsClient;

  @Value("${app.carto.routing.google.api-key:${app.carto.geocoding.google.api-key:}}")
  private String apiKey;

  @Value("${app.carto.routing.google.base-url:https://maps.googleapis.com/maps/api/directions/json}")
  private String baseUrl;

  /** A real Google road route: decoded points + total distance/duration. */
  public record RouteResult(List<RoutePointDto> points, int distanceMeters, int durationSeconds) {}

  /**
   * Calls the Google Directions API and returns the decoded route (points + distance + duration).
   * Returns empty if the API key is not configured or if the call fails — the caller then falls
   * back to a straight line (and must NOT bill a Google call).
   */
  public Optional<RouteResult> getRoute(
      double originLat, double originLng, double destLat, double destLng) {

    if (StringUtils.isBlank(apiKey)) {
      log.debug("Google Directions API key not configured — skipping road routing");
      return Optional.empty();
    }

    try {
      JsonNode root =
          googleMapsClient.get(
              baseUrl,
              Map.of(
                  "origin", originLat + "," + originLng,
                  "destination", destLat + "," + destLng,
                  "mode", "driving",
                  "key", apiKey));

      String status = root.path("status").asText("");
      if (!"OK".equalsIgnoreCase(status)) {
        log.warn(
            "Google Directions API returned status '{}' for route {},{} -> {},{}",
            status, originLat, originLng, destLat, destLng);
        return Optional.empty();
      }

      JsonNode routes = root.path("routes");
      if (!routes.isArray() || routes.isEmpty()) {
        return Optional.empty();
      }

      JsonNode route = routes.get(0);
      String encodedPolyline = route.path("overview_polyline").path("points").asText("");
      if (encodedPolyline.isBlank()) {
        return Optional.empty();
      }

      // Sum distance/duration across legs (single leg for a direct origin → destination).
      int distanceMeters = 0;
      int durationSeconds = 0;
      for (JsonNode leg : route.path("legs")) {
        distanceMeters += leg.path("distance").path("value").asInt(0);
        durationSeconds += leg.path("duration").path("value").asInt(0);
      }

      List<RoutePointDto> points = PolylineDecoder.decode(encodedPolyline);
      log.debug("Decoded {} route points ({} m, {} s) from Google Directions API",
          points.size(), distanceMeters, durationSeconds);
      return Optional.of(new RouteResult(points, distanceMeters, durationSeconds));

    } catch (Exception e) {
      log.warn("Google Directions API call failed: {}", e.getMessage());
      return Optional.empty();
    }
  }
}
