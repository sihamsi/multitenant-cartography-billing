package com.geotenant.cartography.tmsdata;

import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/carto/v1/locations")
@RequiredArgsConstructor
public class TmsLocationController {

  private final TmsLocationService tmsLocationService;

  /**
   * GET /api/carto/v1/locations/parties
   * Returns client party locations grouped by city from the tenant's TMS database.
   */
  @GetMapping("/parties")
  public List<PartyLocationDto> getPartyLocations() {
    return tmsLocationService.getPartyLocations();
  }

  /**
   * GET /api/carto/v1/locations/carriers
   * Returns transporter/carrier locations (compagnie_role=2) grouped by city.
   * Used to display the geographic distribution of carriers on the map.
   */
  @GetMapping("/carriers")
  public List<CarrierLocationDto> getCarrierLocations() {
    return tmsLocationService.getCarrierLocations();
  }

  /**
   * GET /api/carto/v1/locations/party-points
   * Individual geolocated parties (addresses) from eb_party — usable as TR origin/destination.
   */
  @GetMapping("/party-points")
  public List<PartyPointDto> getPartyPoints() {
    return tmsLocationService.getPartyPoints();
  }

  /**
   * GET /api/carto/v1/locations/transports
   * Real transports (eb_demande) with geolocated origin/destination — the TR-form use case.
   */
  @GetMapping("/transports")
  public List<TransportDto> getTransports() {
    return tmsLocationService.getTransports();
  }
}
