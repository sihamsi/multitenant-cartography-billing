package com.geotenant.cartography.config;

import java.math.BigDecimal;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Single source of truth for billing economics.
 *
 * <ul>
 *   <li>Google charges us in USD (see {@code CallType}).</li>
 *   <li>{@code usdToEur} converts that to our EUR cost.</li>
 *   <li>{@code markupMultiplier} is the reseller markup applied to our cost to get the
 *       tenant price. Industry-standard cost-plus model: price = cost × multiplier.
 *       Default 2.0 → 50% gross margin. MUST stay &gt; 1.0 to avoid selling below cost.</li>
 * </ul>
 */
@ConfigurationProperties(prefix = "app.carto.pricing")
public record PricingProperties(BigDecimal usdToEur, BigDecimal markupMultiplier) {

  public PricingProperties {
    if (usdToEur == null) {
      usdToEur = new BigDecimal("0.92");
    }
    if (markupMultiplier == null) {
      markupMultiplier = new BigDecimal("2.0");
    }
  }
}
