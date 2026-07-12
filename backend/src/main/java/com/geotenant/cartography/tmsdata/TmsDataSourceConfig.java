package com.geotenant.cartography.tmsdata;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.jdbc.core.JdbcTemplate;

/**
 * Builds one read-only {@link JdbcTemplate} per tenant database (lazy connections, no
 * Flyway — those databases are owned by tms-backend). The service then routes to the
 * template matching the current tenant.
 */
@Configuration
@Slf4j
public class TmsDataSourceConfig {

  @Bean(name = "tmsJdbcTemplates")
  public Map<String, JdbcTemplate> tmsJdbcTemplates(TmsProperties props) {
    Map<String, JdbcTemplate> templates = new LinkedHashMap<>();
    if (props.tenants() == null || props.tenants().isEmpty()) {
      log.warn("No app.tms.tenants configured — location data will be empty.");
      return templates;
    }

    props.tenants().forEach((tenant, db) -> {
      HikariConfig config = new HikariConfig();
      config.setJdbcUrl(db.url());
      config.setUsername(db.username());
      config.setPassword(db.password());
      config.setDriverClassName("org.postgresql.Driver");
      config.setPoolName("tms-ro-" + tenant);
      config.setMaximumPoolSize(5);
      config.setMinimumIdle(0);          // lazy: no connection until first query
      config.setReadOnly(true);
      config.setConnectionTimeout(5_000);
      config.setIdleTimeout(60_000);
      config.setMaxLifetime(300_000);

      JdbcTemplate template = new JdbcTemplate(new HikariDataSource(config));
      template.setQueryTimeout(30);
      templates.put(tenant, template);
      log.info("TMS read-only datasource configured for tenant '{}'", tenant);
    });

    return templates;
  }
}
