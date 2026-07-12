package com.geotenant.cartography.tenant;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TenantContextService {

  @Value("${app.dev.bypass-auth:false}")
  private boolean devBypassAuth;

  /**
   * Returns the current tenant ID, or null if not available (no throw).
   * Used by providers to add the Google Maps &channel= tag without breaking
   * requests that come without a tenant context (e.g. health checks).
   */
  public String currentTenantIdOrNull() {
    try {
      return getRequiredTenantId();
    } catch (Exception e) {
      return null;
    }
  }

  public String getRequiredTenantId() {
    // Dev mode ONLY: accept a plain X-Tenant-Id header without a JWT.
    // Never trusted in production — otherwise an authenticated tenant could
    // impersonate another by setting the header (cross-tenant data access).
    if (devBypassAuth) {
      String headerTenant = getTenantFromHeader();
      if (StringUtils.hasText(headerTenant)) {
        return headerTenant.trim();
      }
    }

    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth == null || !(auth.getPrincipal() instanceof Jwt jwt)) {
      throw new IllegalArgumentException("Missing JWT authentication");
    }

    String tenantId = firstClaim(jwt, "tenantId", "tenant_id", "tenant");
    if (!StringUtils.hasText(tenantId)) {
      throw new IllegalArgumentException("Missing tenantId claim in JWT");
    }
    return tenantId.trim();
  }

  /**
   * Enforces admin access. In dev-bypass mode access is allowed (no auth at all);
   * otherwise the caller's JWT must carry {@code role=ADMIN}. Throws 403 otherwise.
   *
   * <p>Note: full production validation of the admin (HS256) token alongside Keycloak
   * realms requires multi-issuer JWT decoding — tracked separately. This guard already
   * closes the hole where ANY authenticated tenant could read all tenants' data.
   */
  public void requireAdmin() {
    if (devBypassAuth) {
      return;
    }
    Authentication auth = SecurityContextHolder.getContext().getAuthentication();
    if (auth != null && auth.getPrincipal() instanceof Jwt jwt) {
      String role = jwt.getClaimAsString("role");
      if ("ADMIN".equalsIgnoreCase(role)) {
        return;
      }
    }
    throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Admin access required");
  }

  private String getTenantFromHeader() {
    try {
      ServletRequestAttributes attrs =
          (ServletRequestAttributes) RequestContextHolder.currentRequestAttributes();
      HttpServletRequest request = attrs.getRequest();
      return request.getHeader("X-Tenant-Id");
    } catch (Exception e) {
      return null;
    }
  }

  private String firstClaim(Jwt jwt, String... names) {
    for (String name : names) {
      String v = jwt.getClaimAsString(name);
      if (StringUtils.hasText(v)) {
        return v;
      }
    }
    return null;
  }
}
