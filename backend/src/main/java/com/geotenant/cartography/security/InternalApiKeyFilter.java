package com.geotenant.cartography.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
@RequiredArgsConstructor
public class InternalApiKeyFilter extends OncePerRequestFilter {

  @Value("${app.internal-api-key:local-dev-internal-key}")
  private String internalApiKey;

  @Override
  protected boolean shouldNotFilter(HttpServletRequest request) {
    return !("/api/carto/v1/tenants/bootstrap".equals(request.getRequestURI())
        && "POST".equalsIgnoreCase(request.getMethod()));
  }

  @Override
  protected void doFilterInternal(
      HttpServletRequest request, HttpServletResponse response, FilterChain filterChain)
      throws ServletException, IOException {
    String incomingApiKey = request.getHeader("X-Internal-Api-Key");
    if (!StringUtils.hasText(internalApiKey) || !internalApiKey.equals(incomingApiKey)) {
      response.setStatus(HttpStatus.UNAUTHORIZED.value());
      response.getWriter().write("Invalid internal API key");
      return;
    }
    filterChain.doFilter(request, response);
  }
}
