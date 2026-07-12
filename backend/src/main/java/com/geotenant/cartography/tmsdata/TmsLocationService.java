package com.geotenant.cartography.tmsdata;

import com.geotenant.cartography.api.dto.MapsGeocodeRequestDto;
import com.geotenant.cartography.billing.ApiCallLogService;
import com.geotenant.cartography.billing.CallType;
import com.geotenant.cartography.geocoding.GeocodingProvider;
import com.geotenant.cartography.tenant.TenantContextService;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;

@Service
@Slf4j
public class TmsLocationService {

  /** Clients/parties (work.eb_party) aggregated by city — coordinates resolved separately. */
  private static final String PARTIES_BY_CITY_QUERY = """
      SELECT
          MAX(city)                 AS city,
          LOWER(TRIM(country_code)) AS country_code,
          UPPER(TRIM(city))         AS city_key,
          COUNT(*)                  AS cnt
      FROM work.eb_party
      WHERE city IS NOT NULL AND country_code IS NOT NULL
      GROUP BY UPPER(TRIM(city)), LOWER(TRIM(country_code))
      ORDER BY COUNT(*) DESC
      LIMIT 60
      """;

  /** Carriers (compagnie_role = 2) aggregated by city — coordinates resolved separately. */
  private static final String CARRIERS_BY_CITY_QUERY = """
      SELECT
          MAX(city)                 AS city,
          LOWER(TRIM(country_code)) AS country_code,
          UPPER(TRIM(city))         AS city_key,
          COUNT(*)                  AS cnt
      FROM work.eb_compagnie
      WHERE compagnie_role = 2 AND city IS NOT NULL
      GROUP BY UPPER(TRIM(city)), LOWER(TRIM(country_code))
      ORDER BY COUNT(*) DESC
      LIMIT 60
      """;

  /** City → coordinates from the geocoding cache (used to avoid re-geocoding). */
  private static final String CACHE_COORDS_QUERY = """
      SELECT UPPER(TRIM(city)) AS city_key, AVG(lat) AS lat, AVG(lon) AS lon
      FROM work.google_geocoding_record
      WHERE status = 'OK' AND lat IS NOT NULL AND lon IS NOT NULL
        AND ABS(lat) BETWEEN 0.001 AND 90 AND ABS(lon) BETWEEN 0.001 AND 180
      GROUP BY UPPER(TRIM(city))
      """;

  /** Max carrier cities geocoded via Google per cold load (memo-cached afterwards). */
  private static final int MAX_GEOCODE_PER_LOAD = 50;

  /** Process-wide memo of geocoded cities ("country|CITY" → [lat,lon]), shared across tenants. */
  private static final Map<String, double[]> GEOCODE_MEMO = new ConcurrentHashMap<>();

  private final Map<String, JdbcTemplate> tmsJdbcTemplates;
  private final TenantContextService tenantContextService;
  private final GeocodingProvider geocodingProvider;
  private final ApiCallLogService apiCallLogService;
  private final String defaultTenant;

  public TmsLocationService(
      @Qualifier("tmsJdbcTemplates") Map<String, JdbcTemplate> tmsJdbcTemplates,
      TenantContextService tenantContextService,
      GeocodingProvider geocodingProvider,
      ApiCallLogService apiCallLogService,
      TmsProperties props) {
    this.tmsJdbcTemplates = tmsJdbcTemplates;
    this.tenantContextService = tenantContextService;
    this.geocodingProvider = geocodingProvider;
    this.apiCallLogService = apiCallLogService;
    this.defaultTenant = props.defaultTenant();
    log.info("TmsLocationService initialized for tenants: {}", tmsJdbcTemplates.keySet());
  }

  /** Returns the read-only JdbcTemplate for the current tenant (or the default), or null. */
  private JdbcTemplate currentTemplate() {
    String tenant = tenantContextService.currentTenantIdOrNull();
    JdbcTemplate template = tenant != null ? tmsJdbcTemplates.get(tenant) : null;
    if (template == null && defaultTenant != null) {
      template = tmsJdbcTemplates.get(defaultTenant);
    }
    if (template == null) {
      log.warn("No TMS datasource configured for tenant '{}'", tenant);
    }
    return template;
  }

  /** A city aggregate before coordinates are resolved. */
  private record CityAgg(String city, String country, String cityKey, long count) {}

  /** A city with resolved coordinates. */
  private record GeoCity(String city, String country, long count, double lat, double lng) {}

  /**
   * Aggregates cities (via {@code byCityQuery}) and resolves each city's coordinates:
   * geocoding cache → process memo → Google geocoding (bounded per load). Cities that
   * cannot be located are dropped.
   */
  private List<GeoCity> resolveCities(JdbcTemplate jdbc, String byCityQuery) {
    List<CityAgg> cities = jdbc.query(byCityQuery, (rs, row) ->
        new CityAgg(rs.getString("city"), rs.getString("country_code"),
            rs.getString("city_key"), rs.getLong("cnt")));

    Map<String, double[]> cache = new HashMap<>();
    jdbc.query(CACHE_COORDS_QUERY, rs -> {
      cache.put(rs.getString("city_key"), new double[]{rs.getDouble("lat"), rs.getDouble("lon")});
    });

    List<GeoCity> out = new ArrayList<>();
    int geocoded = 0;
    for (CityAgg c : cities) {
      double[] coords = cache.get(c.cityKey());
      if (coords == null) {
        String memoKey = (c.country() == null ? "" : c.country()) + "|" + c.cityKey();
        coords = GEOCODE_MEMO.get(memoKey);
        if (coords == null && geocoded < MAX_GEOCODE_PER_LOAD) {
          long start = System.currentTimeMillis();
          var res = geocodingProvider.geocode(
              new MapsGeocodeRequestDto(c.city(), null, null, c.country(), null, null));
          geocoded++;
          // A real Google geocoding call was consumed → bill it to the current tenant.
          String tenant = tenantContextService.currentTenantIdOrNull();
          if (tenant == null) tenant = defaultTenant;
          apiCallLogService.log(
              tenant, CallType.GEOCODE, res.isPresent(), System.currentTimeMillis() - start);
          if (res.isPresent()) {
            coords = new double[]{res.get().latitude(), res.get().longitude()};
            GEOCODE_MEMO.put(memoKey, coords);
          }
        }
      }
      if (coords != null) {
        out.add(new GeoCity(c.city(), c.country(), c.count(), coords[0], coords[1]));
      }
    }
    return out;
  }

  public List<PartyLocationDto> getPartyLocations() {
    JdbcTemplate jdbc = currentTemplate();
    if (jdbc == null) {
      return Collections.emptyList();
    }
    try {
      List<PartyLocationDto> results = resolveCities(jdbc, PARTIES_BY_CITY_QUERY).stream()
          .map(g -> new PartyLocationDto(null, null, g.city(), g.country(), null, g.lat(), g.lng(), g.count()))
          .toList();
      log.info("Fetched {} party locations", results.size());
      return results;
    } catch (Exception e) {
      log.warn("Failed to fetch party locations: {}", e.getMessage());
      return Collections.emptyList();
    }
  }

  public List<CarrierLocationDto> getCarrierLocations() {
    JdbcTemplate jdbc = currentTemplate();
    if (jdbc == null) {
      return Collections.emptyList();
    }
    try {
      List<CarrierLocationDto> results = resolveCities(jdbc, CARRIERS_BY_CITY_QUERY).stream()
          .map(g -> new CarrierLocationDto(g.city(), g.country(), g.lat(), g.lng(), g.count()))
          .toList();
      log.info("Fetched {} carrier locations", results.size());
      return results;
    } catch (Exception e) {
      log.warn("Failed to fetch carrier locations: {}", e.getMessage());
      return Collections.emptyList();
    }
  }

  /**
   * Geolocated addresses usable as a TR origin/destination. Source = the geocoding cache
   * (work.google_geocoding_record), since eb_party carries no usable coordinates here.
   * One entry per (city, country_code) with its coordinates.
   */
  private static final String PARTY_POINTS_QUERY = """
      SELECT
          MAX(city)    AS city,
          country_code,
          AVG(lat)     AS latitude,
          AVG(lon)     AS longitude
      FROM work.google_geocoding_record
      WHERE status = 'OK'
        AND lat IS NOT NULL
        AND lon IS NOT NULL
        AND ABS(lat) BETWEEN 0.001 AND 90
        AND ABS(lon) BETWEEN 0.001 AND 180
        AND city IS NOT NULL
      GROUP BY UPPER(TRIM(city)), country_code
      ORDER BY MAX(city)
      LIMIT 500
      """;

  public List<PartyPointDto> getPartyPoints() {
    JdbcTemplate tmsJdbcTemplate = currentTemplate();
    if (tmsJdbcTemplate == null) {
      return Collections.emptyList();
    }
    try {
      List<PartyPointDto> results = tmsJdbcTemplate.query(PARTY_POINTS_QUERY, (rs, row) ->
          new PartyPointDto(
              null,
              null,
              rs.getString("city"),
              rs.getString("country_code"),
              rs.getDouble("latitude"),
              rs.getDouble("longitude")
          ));
      log.info("Fetched {} party points", results.size());
      return results;
    } catch (Exception e) {
      log.warn("Failed to fetch party points: {}", e.getMessage());
      return Collections.emptyList();
    }
  }

  /**
   * Real transports (work.eb_demande) whose origin AND destination cities are geocoded,
   * so they can be drawn on the map. Coordinates come from the geocoding cache, matched
   * on the transport's origin/destination city labels. This is the TR-form use case.
   */
  private static final String TRANSPORTS_QUERY = """
      WITH geo AS (
          SELECT UPPER(TRIM(city)) AS city_key,
                 AVG(lat)          AS lat,
                 AVG(lon)          AS lon
          FROM work.google_geocoding_record
          WHERE status = 'OK' AND lat IS NOT NULL AND lon IS NOT NULL AND city IS NOT NULL
          GROUP BY UPPER(TRIM(city))
      ),
      recent AS (
          SELECT eb_demande_num, libelle_origin_city, _libelle_origin_country,
                 libelle_dest_city, _libelle_dest_country,
                 nom_transporteur, prix_transporteur_final
          FROM work.eb_demande
          WHERE libelle_origin_city IS NOT NULL
            AND libelle_dest_city IS NOT NULL
            AND UPPER(TRIM(libelle_origin_city)) <> UPPER(TRIM(libelle_dest_city))
          ORDER BY eb_demande_num DESC
          LIMIT 3000
      )
      SELECT
          d.eb_demande_num            AS reference,
          d.libelle_origin_city       AS origin_city,
          d._libelle_origin_country   AS origin_country,
          go.lat                      AS origin_lat,
          go.lon                      AS origin_lng,
          d.libelle_dest_city         AS dest_city,
          d._libelle_dest_country     AS dest_country,
          gd.lat                      AS dest_lat,
          gd.lon                      AS dest_lng,
          d.nom_transporteur          AS carrier_name,
          d.prix_transporteur_final   AS carrier_price
      FROM recent d
      JOIN geo go ON go.city_key = UPPER(TRIM(d.libelle_origin_city))
      JOIN geo gd ON gd.city_key = UPPER(TRIM(d.libelle_dest_city))
      ORDER BY d.eb_demande_num DESC
      LIMIT 200
      """;

  public List<TransportDto> getTransports() {
    JdbcTemplate tmsJdbcTemplate = currentTemplate();
    if (tmsJdbcTemplate == null) {
      return Collections.emptyList();
    }
    try {
      List<TransportDto> results = tmsJdbcTemplate.query(TRANSPORTS_QUERY, (rs, row) ->
          new TransportDto(
              rs.getString("reference"),
              rs.getString("origin_city"),
              rs.getString("origin_country"),
              rs.getDouble("origin_lat"),
              rs.getDouble("origin_lng"),
              rs.getString("dest_city"),
              rs.getString("dest_country"),
              rs.getDouble("dest_lat"),
              rs.getDouble("dest_lng"),
              rs.getString("carrier_name"),
              rs.getBigDecimal("carrier_price") != null
                  ? rs.getBigDecimal("carrier_price").doubleValue() : null
          ));
      log.info("Fetched {} transports", results.size());
      return results;
    } catch (Exception e) {
      log.warn("Failed to fetch transports: {}", e.getMessage());
      return Collections.emptyList();
    }
  }
}
