package com.geotenant.cartography.security;

import jakarta.servlet.http.HttpServletRequest;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManagerResolver;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.CorsConfigurationSource;

@Configuration
@EnableMethodSecurity
public class SecurityConfig {

  @Value("${app.dev.bypass-auth:false}")
  private boolean devBypassAuth;

  @Bean
  SecurityFilterChain securityFilterChain(
      HttpSecurity http,
      InternalApiKeyFilter internalApiKeyFilter,
      CorsConfigurationSource corsConfigurationSource,
      AuthenticationManagerResolver<HttpServletRequest> jwtAuthenticationManagerResolver) throws Exception {

    http.csrf(csrf -> csrf.disable());
    http.cors(cors -> cors.configurationSource(corsConfigurationSource));
    http.sessionManagement(sm -> sm.sessionCreationPolicy(SessionCreationPolicy.STATELESS));

    if (devBypassAuth) {
      // Dev/test mode: all requests allowed, tenant resolved from X-Tenant-Id header
      http.authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
    } else {
      http.authorizeHttpRequests(
          auth ->
              auth.requestMatchers("/actuator/health", "/actuator/info")
                  .permitAll()
                  .requestMatchers(HttpMethod.POST, "/api/carto/v1/tenants/bootstrap")
                  .permitAll()
                  .requestMatchers(HttpMethod.POST, "/api/carto/v1/auth/admin/login")
                  .permitAll()
                  .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html")
                  .permitAll()
                  .anyRequest()
                  .authenticated());
      // Multi-issuer: validate the internal admin (HS256) token AND each Keycloak realm.
      http.oauth2ResourceServer(
          oauth -> oauth.authenticationManagerResolver(jwtAuthenticationManagerResolver));
      http.addFilterBefore(
          internalApiKeyFilter,
          org.springframework.security.oauth2.server.resource.web.BearerTokenAuthenticationFilter.class);
    }

    return http.build();
  }
}
