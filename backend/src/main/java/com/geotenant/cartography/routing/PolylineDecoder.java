package com.geotenant.cartography.routing;

import com.geotenant.cartography.api.dto.RoutePointDto;
import java.util.ArrayList;
import java.util.List;

/**
 * Decodes Google's encoded polyline format into a list of route points.
 * See: https://developers.google.com/maps/documentation/utilities/polylinealgorithm
 */
public final class PolylineDecoder {

  private PolylineDecoder() {}

  public static List<RoutePointDto> decode(String encoded) {
    List<RoutePointDto> points = new ArrayList<>();
    if (encoded == null || encoded.isBlank()) return points;

    int index = 0;
    int len = encoded.length();
    int lat = 0;
    int lng = 0;

    while (index < len) {
      // Decode latitude delta
      int b, shift = 0, result = 0;
      do {
        b = encoded.charAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      int dlat = ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));
      lat += dlat;

      // Decode longitude delta
      shift = 0;
      result = 0;
      do {
        b = encoded.charAt(index++) - 63;
        result |= (b & 0x1f) << shift;
        shift += 5;
      } while (b >= 0x20);
      int dlng = ((result & 1) != 0 ? ~(result >> 1) : (result >> 1));
      lng += dlng;

      points.add(new RoutePointDto(lat / 1e5, lng / 1e5));
    }

    return points;
  }
}
