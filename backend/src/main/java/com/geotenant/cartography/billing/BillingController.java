package com.geotenant.cartography.billing;

import com.geotenant.cartography.tenant.TenantContextService;
import java.time.YearMonth;
import java.time.format.DateTimeParseException;
import java.util.List;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/carto/v1/billing")
@RequiredArgsConstructor
public class BillingController {

  private final ApiCallLogService billingService;
  private final TenantContextService tenantContextService;

  /**
   * GET /api/carto/v1/billing/summary?month=2026-05
   * Returns usage and estimated cost for the current tenant.
   */
  @GetMapping("/summary")
  public BillingSummaryDto getMySummary(
      @RequestParam(required = false) String month) {
    String tenantId = tenantContextService.getRequiredTenantId();
    return billingService.getSummaryForTenant(tenantId, parseMonth(month));
  }

  /**
   * GET /api/carto/v1/billing/all?month=2026-05
   * Returns usage for ALL tenants — ADMIN only.
   */
  @GetMapping("/all")
  public List<BillingSummaryDto> getAllTenants(
      @RequestParam(required = false) String month) {
    tenantContextService.requireAdmin();
    return billingService.getAllTenantsSummary(parseMonth(month));
  }

  /**
   * GET /api/carto/v1/billing/total
   * Returns the all-time (cumulative) usage and cost for the current tenant.
   */
  @GetMapping("/total")
  public BillingSummaryDto getMyTotal() {
    String tenantId = tenantContextService.getRequiredTenantId();
    return billingService.getTotalForTenant(tenantId);
  }

  /** Parses the month param, turning a malformed value into a 400 (not a 500). */
  private static YearMonth parseMonth(String month) {
    if (month == null || month.isBlank()) {
      return YearMonth.now();
    }
    try {
      return YearMonth.parse(month);
    } catch (DateTimeParseException e) {
      throw new IllegalArgumentException("Invalid 'month' parameter, expected format YYYY-MM");
    }
  }
}
