package com.geotenant.cartography.config;

import java.util.ArrayList;
import java.util.List;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.stereotype.Component;

/**
 * Fails loud (logs a prominent warning) at startup when the service runs with
 * insecure default secrets while NOT in dev-bypass mode. Does not block startup
 * — it surfaces a misconfiguration that would otherwise ship silently to prod.
 */
@Component
@Slf4j
public class StartupSecurityCheck implements ApplicationRunner {

  @Value("${app.dev.bypass-auth:false}")
  private boolean devBypassAuth;

  @Value("${app.internal-api-key:}")
  private String internalApiKey;

  @Value("${app.crypto.secret:}")
  private String cryptoSecret;

  @Value("${app.admin.password:}")
  private String adminPassword;

  @Value("${app.carto.geocoding.google.api-key:}")
  private String googleApiKey;

  @Override
  public void run(ApplicationArguments args) {
    if (googleApiKey == null || googleApiKey.isBlank()) {
      log.warn("⚠️  No Google geocoding API key set (CARTO_GOOGLE_GEOCODING_API_KEY) — geocoding/routing will return empty results.");
    }

    if (devBypassAuth) {
      log.warn("⚠️  app.dev.bypass-auth=true — authentication is DISABLED. Do NOT use in production.");
      return;
    }

    List<String> insecure = new ArrayList<>();
    if ("local-dev-internal-key".equals(internalApiKey)) {
      insecure.add("app.internal-api-key");
    }
    if ("local-dev-cartography-secret-key-32b".equals(cryptoSecret)) {
      insecure.add("app.crypto.secret");
    }
    if ("123456789".equals(adminPassword)) {
      insecure.add("app.admin.password");
    }

    if (!insecure.isEmpty()) {
      log.error(
          "🔓 SECURITY: default secret(s) in use while auth is enabled: {}. "
              + "Override them via environment variables before deploying.",
          insecure);
    }
  }
}
