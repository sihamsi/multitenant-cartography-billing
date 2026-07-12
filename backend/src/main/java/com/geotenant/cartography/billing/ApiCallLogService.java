package com.geotenant.cartography.billing;

import com.geotenant.cartography.config.PricingProperties;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.Instant;
import java.time.YearMonth;
import java.time.ZoneOffset;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
@Slf4j
public class ApiCallLogService {

  private final ApiCallLogRepository repository;
  private final PricingProperties pricing;

  /** Per-tenant call counters: [geocode, reverse, route]. */
  private record Counts(long geocode, long reverse, long route) {
    long total() {
      return geocode + reverse + route;
    }
  }

  /** EUR cost WE pay Google for one call of this type. */
  private BigDecimal googleCostEurPerCall(CallType type) {
    return type.costPerCallUsd().multiply(pricing.usdToEur());
  }

  private static BigDecimal money(BigDecimal value) {
    return value.setScale(2, RoundingMode.HALF_UP);
  }

  private BillingSummaryDto toDto(String tenantId, String period, Counts c) {
    BigDecimal googleCostEur =
        googleCostEurPerCall(CallType.GEOCODE).multiply(BigDecimal.valueOf(c.geocode()))
            .add(googleCostEurPerCall(CallType.REVERSE_GEOCODE).multiply(BigDecimal.valueOf(c.reverse())))
            .add(googleCostEurPerCall(CallType.ROUTE_POLYLINE).multiply(BigDecimal.valueOf(c.route())));

    BigDecimal tenantPriceEur = googleCostEur.multiply(pricing.markupMultiplier());
    BigDecimal marginEur = tenantPriceEur.subtract(googleCostEur);

    return new BillingSummaryDto(
        tenantId,
        period,
        c.geocode(),
        c.reverse(),
        c.route(),
        c.total(),
        money(googleCostEur),
        money(tenantPriceEur),
        money(marginEur));
  }

  /** Max DB save attempts before escalating a billing event to a replayable ERROR log. */
  private static final int MAX_LOG_ATTEMPTS = 3;

  /**
   * Records an API call asynchronously — does not block the request thread.
   *
   * <p>Billing must never be lost silently: the save is retried, and if it still fails
   * the event is emitted as a structured ERROR log (marker BILLING_EVENT_LOST) so it can
   * be replayed by ops. (A persistent outbox is the longer-term target.)
   */
  @Async
  public void log(String tenantId, CallType callType, boolean success, long responseTimeMs) {
    ApiCallLog entry = ApiCallLog.builder()
        .tenantId(tenantId)
        .callType(callType)
        .calledAt(Instant.now())
        .success(success)
        .responseTimeMs((int) responseTimeMs)
        .costUnits(1)
        .build();

    for (int attempt = 1; attempt <= MAX_LOG_ATTEMPTS; attempt++) {
      try {
        repository.save(entry);
        return;
      } catch (Exception e) {
        if (attempt == MAX_LOG_ATTEMPTS) {
          log.error("BILLING_EVENT_LOST tenant={} type={} success={} responseTimeMs={} calledAt={} "
                  + "after {} attempts: {}",
              tenantId, callType, success, responseTimeMs, entry.getCalledAt(), MAX_LOG_ATTEMPTS, e.getMessage());
        } else {
          try {
            Thread.sleep(200L * attempt);
          } catch (InterruptedException ie) {
            Thread.currentThread().interrupt();
            log.error("BILLING_EVENT_LOST (interrupted) tenant={} type={} calledAt={}",
                tenantId, callType, entry.getCalledAt());
            return;
          }
        }
      }
    }
  }

  /** Billing summary for a specific tenant for the given month. */
  public BillingSummaryDto getSummaryForTenant(String tenantId, YearMonth month) {
    Instant from = month.atDay(1).atStartOfDay().toInstant(ZoneOffset.UTC);
    Instant to   = month.atEndOfMonth().atTime(23, 59, 59).toInstant(ZoneOffset.UTC);

    long geocode = 0, reverse = 0, route = 0;
    for (Object[] row : repository.countByTypeForTenant(tenantId, from, to)) {
      CallType type  = (CallType) row[0];
      long     count = (Long) row[1];
      switch (type) {
        case GEOCODE         -> geocode = count;
        case REVERSE_GEOCODE -> reverse = count;
        case ROUTE_POLYLINE  -> route   = count;
      }
    }
    return toDto(tenantId, month.toString(), new Counts(geocode, reverse, route));
  }

  /** All-time billing summary for a specific tenant (no period filter). */
  public BillingSummaryDto getTotalForTenant(String tenantId) {
    long geocode = 0, reverse = 0, route = 0;
    for (Object[] row : repository.countByTypeForTenantAllTime(tenantId)) {
      CallType type  = (CallType) row[0];
      long     count = (Long) row[1];
      switch (type) {
        case GEOCODE         -> geocode = count;
        case REVERSE_GEOCODE -> reverse = count;
        case ROUTE_POLYLINE  -> route   = count;
      }
    }
    return toDto(tenantId, "all-time", new Counts(geocode, reverse, route));
  }

  /** Billing summary for ALL tenants for the given month (admin view). */
  public List<BillingSummaryDto> getAllTenantsSummary(YearMonth month) {
    Instant from = month.atDay(1).atStartOfDay().toInstant(ZoneOffset.UTC);
    Instant to   = month.atEndOfMonth().atTime(23, 59, 59).toInstant(ZoneOffset.UTC);

    Map<String, long[]> counters = new LinkedHashMap<>();
    for (Object[] row : repository.countByTenantAndType(from, to)) {
      String   tenantId = (String) row[0];
      CallType type     = (CallType) row[1];
      long     count    = (Long) row[2];
      long[] c = counters.computeIfAbsent(tenantId, k -> new long[3]);
      switch (type) {
        case GEOCODE         -> c[0] = count;
        case REVERSE_GEOCODE -> c[1] = count;
        case ROUTE_POLYLINE  -> c[2] = count;
      }
    }

    return counters.entrySet().stream()
        .map(e -> {
          long[] c = e.getValue();
          return toDto(e.getKey(), month.toString(), new Counts(c[0], c[1], c[2]));
        })
        .toList();
  }
}
