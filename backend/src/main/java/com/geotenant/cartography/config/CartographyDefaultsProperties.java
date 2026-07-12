package com.geotenant.cartography.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "app.carto.defaults")
public record CartographyDefaultsProperties(
    boolean enabled,
    String googleMapsJavascriptApiKey) {}
