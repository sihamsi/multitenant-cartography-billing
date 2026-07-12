package com.geotenant.cartography.geocoding;

import com.geotenant.cartography.api.dto.GeocodeResultDto;
import com.geotenant.cartography.api.dto.MapsGeocodeRequestDto;
import com.geotenant.cartography.api.dto.ReverseGeocodeRequestDto;
import com.geotenant.cartography.api.dto.ReverseGeocodeResultDto;
import com.geotenant.cartography.api.dto.RoutePointDto;
import com.geotenant.cartography.api.dto.RoutePolylineRequestDto;
import com.geotenant.cartography.api.dto.RoutePolylineResultDto;
import com.geotenant.cartography.routing.GoogleDirectionsProvider;
import java.util.List;
import java.util.Optional;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class CartographyGeoService {

  private final GeocodingProvider geocodingProvider;
  private final GoogleDirectionsProvider directionsProvider;

  /**
   * Result wrappers carrying a {@code billable} flag: true only when an external
   * Google call was actually performed. Short-circuited / invalid requests and
   * straight-line fallbacks are NOT billable, so the tenant is never charged for
   * a Google request that never happened.
   */
  /** {@code billable} = a real Google call happened (so the tenant is charged). */
  public record GeocodeOutcome(GeocodeResultDto result, boolean billable) {}

  public record ReverseOutcome(ReverseGeocodeResultDto result, boolean billable) {}

  public record RouteOutcome(RoutePolylineResultDto result, boolean billable) {}

  public GeocodeOutcome geocode(MapsGeocodeRequestDto request) {
    if (request == null || StringUtils.isBlank(request.countryCode())) {
      return new GeocodeOutcome(GeocodeResultDto.notFound(), false);
    }
    String cityHint =
        StringUtils.firstNonBlank(request.city(), request.addressLine(), request.company());
    if (StringUtils.isAllBlank(cityHint, request.zipCode())) {
      return new GeocodeOutcome(GeocodeResultDto.notFound(), false);
    }

    // Valid input → we hit Google → billable, regardless of whether a match was found.
    Optional<GeocodingProvider.Coordinates> coordinates = geocodingProvider.geocode(request);
    GeocodeResultDto dto =
        coordinates
            .map(c -> new GeocodeResultDto(true, c.latitude(), c.longitude()))
            .orElseGet(GeocodeResultDto::notFound);
    return new GeocodeOutcome(dto, true);
  }

  public ReverseOutcome reverseGeocode(ReverseGeocodeRequestDto request) {
    if (request == null || request.latitude() == null || request.longitude() == null) {
      return new ReverseOutcome(ReverseGeocodeResultDto.notFound(), false);
    }
    ReverseGeocodeResultDto dto =
        geocodingProvider
            .reverseGeocode(request.latitude(), request.longitude())
            .orElseGet(ReverseGeocodeResultDto::notFound);
    return new ReverseOutcome(dto, true);
  }

  public RouteOutcome routePolyline(RoutePolylineRequestDto request) {
    if (request == null
        || request.originLatitude() == null
        || request.originLongitude() == null
        || request.destinationLatitude() == null
        || request.destinationLongitude() == null) {
      return new RouteOutcome(new RoutePolylineResultDto(false, null, List.of(), true, null, null), false);
    }

    // Try real Google Directions API first → billable only on a real route.
    Optional<GoogleDirectionsProvider.RouteResult> route =
        directionsProvider.getRoute(
            request.originLatitude(), request.originLongitude(),
            request.destinationLatitude(), request.destinationLongitude());

    if (route.isPresent()) {
      GoogleDirectionsProvider.RouteResult r = route.get();
      return new RouteOutcome(
          new RoutePolylineResultDto(true, null, r.points(), false, r.distanceMeters(), r.durationSeconds()),
          true);
    }

    // Fallback: straight line — no Google call consumed → not billable.
    // Distance is still provided (great-circle); duration is unknown (no routing).
    List<RoutePointDto> fallbackPoints =
        List.of(
            new RoutePointDto(request.originLatitude(), request.originLongitude()),
            new RoutePointDto(request.destinationLatitude(), request.destinationLongitude()));
    int straightLineMeters = (int) Math.round(haversineMeters(
        request.originLatitude(), request.originLongitude(),
        request.destinationLatitude(), request.destinationLongitude()));
    return new RouteOutcome(
        new RoutePolylineResultDto(true, null, fallbackPoints, true, straightLineMeters, null), false);
  }

  /** Great-circle distance in meters. */
  private static double haversineMeters(double aLat, double aLng, double bLat, double bLng) {
    double r = 6_371_000;
    double dLat = Math.toRadians(bLat - aLat);
    double dLng = Math.toRadians(bLng - aLng);
    double h = Math.sin(dLat / 2) * Math.sin(dLat / 2)
        + Math.cos(Math.toRadians(aLat)) * Math.cos(Math.toRadians(bLat))
        * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * r * Math.asin(Math.sqrt(h));
  }
}
