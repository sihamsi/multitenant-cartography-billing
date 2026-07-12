package com.geotenant.cartography.geocoding;

import com.geotenant.cartography.api.dto.MapsGeocodeRequestDto;
import com.geotenant.cartography.api.dto.ReverseGeocodeResultDto;
import java.util.Optional;

public interface GeocodingProvider {

  Optional<Coordinates> geocode(MapsGeocodeRequestDto request);

  Optional<ReverseGeocodeResultDto> reverseGeocode(double latitude, double longitude);

  record Coordinates(double latitude, double longitude) {}
}
