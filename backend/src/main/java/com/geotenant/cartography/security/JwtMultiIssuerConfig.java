package com.geotenant.cartography.security;

import jakarta.servlet.http.HttpServletRequest;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.spec.SecretKeySpec;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.AuthenticationManagerResolver;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationProvider;
import org.springframework.security.oauth2.server.resource.authentication.JwtIssuerAuthenticationManagerResolver;

/**
 * Multi-issuer JWT validation for the resource server:
 * <ul>
 *   <li>the internal admin token (HS256, symmetric key shared with {@link AdminAuthService});</li>
 *   <li>each Keycloak tenant realm (RS256, JWKS fetched lazily — no network at startup).</li>
 * </ul>
 * The right validator is chosen from the token's {@code iss} claim.
 *
 * <p>Only used when {@code app.dev.bypass-auth=false} (see {@code SecurityConfig}); building this
 * bean performs no network calls, so it is safe to create even in dev.
 */
@Configuration
@Slf4j
public class JwtMultiIssuerConfig {

  @Value("${app.crypto.secret:local-dev-cartography-secret-key-32b}")
  private String cryptoSecret;

  @Value("${app.admin.issuer:geotenant-cartography}")
  private String adminIssuer;

  @Value("${app.keycloak.tenant-a.issuer-uri:}")
  private String tenantAIssuer;

  @Value("${app.keycloak.tenant-b.issuer-uri:}")
  private String tenantBIssuer;

  @Bean
  AuthenticationManagerResolver<HttpServletRequest> jwtAuthenticationManagerResolver() {
    Map<String, AuthenticationManager> managers = new HashMap<>();

    // 1) Internal admin token — HS256, same symmetric key as AdminAuthService.
    byte[] keyBytes = Arrays.copyOf(cryptoSecret.getBytes(StandardCharsets.UTF_8), 32);
    NimbusJwtDecoder adminDecoder = NimbusJwtDecoder
        .withSecretKey(new SecretKeySpec(keyBytes, "HmacSHA256"))
        .macAlgorithm(MacAlgorithm.HS256)
        .build();
    adminDecoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(adminIssuer));
    managers.put(adminIssuer, authManager(adminDecoder));

    // 2) Keycloak tenant realms — RS256, lazy JWKS (no startup network dependency).
    addKeycloakRealm(managers, tenantAIssuer);
    addKeycloakRealm(managers, tenantBIssuer);

    log.info("Multi-issuer JWT resolver configured for issuers: {}", managers.keySet());
    return new JwtIssuerAuthenticationManagerResolver(
        (AuthenticationManagerResolver<String>) managers::get);
  }

  private void addKeycloakRealm(Map<String, AuthenticationManager> managers, String issuer) {
    if (issuer == null || issuer.isBlank()) {
      return;
    }
    String jwkSetUri = issuer.replaceAll("/$", "") + "/protocol/openid-connect/certs";
    NimbusJwtDecoder decoder = NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build();
    decoder.setJwtValidator(JwtValidators.createDefaultWithIssuer(issuer));
    managers.put(issuer, authManager(decoder));
  }

  private AuthenticationManager authManager(NimbusJwtDecoder decoder) {
    JwtAuthenticationProvider provider = new JwtAuthenticationProvider(decoder);
    provider.setJwtAuthenticationConverter(roleConverter());
    return new ProviderManager(provider);
  }

  /** Maps the admin {@code role} claim and Keycloak {@code realm_access.roles} to ROLE_* authorities. */
  private JwtAuthenticationConverter roleConverter() {
    JwtAuthenticationConverter converter = new JwtAuthenticationConverter();
    converter.setJwtGrantedAuthoritiesConverter(JwtMultiIssuerConfig::extractAuthorities);
    return converter;
  }

  private static Collection<GrantedAuthority> extractAuthorities(Jwt jwt) {
    Collection<GrantedAuthority> authorities = new ArrayList<>();

    String role = jwt.getClaimAsString("role");
    if (role != null && !role.isBlank()) {
      authorities.add(new SimpleGrantedAuthority("ROLE_" + role.toUpperCase()));
    }

    Object realmAccess = jwt.getClaim("realm_access");
    if (realmAccess instanceof Map<?, ?> ra && ra.get("roles") instanceof Collection<?> roles) {
      for (Object r : roles) {
        authorities.add(new SimpleGrantedAuthority("ROLE_" + r.toString().toUpperCase()));
      }
    }
    return authorities;
  }
}
