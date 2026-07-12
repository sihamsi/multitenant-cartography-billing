package com.geotenant.cartography.tmsdata;

import java.util.Map;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Per-tenant read-only TMS databases. Each tenant's party/carrier data lives in its
 * own database (e.g. tenant-a → tms_tenant_a), so locations must be read from the
 * database matching the current tenant — not a single shared one.
 *
 * @param defaultTenant tenant used when no tenant context is available (e.g. admin)
 * @param tenants       tenantId → database connection
 */
@ConfigurationProperties(prefix = "app.tms")
public record TmsProperties(String defaultTenant, Map<String, Db> tenants) {

  public record Db(String url, String username, String password) {}
}
