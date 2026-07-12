package com.geotenant.cartography.config;

import com.zaxxer.hikari.HikariConfig;
import com.zaxxer.hikari.HikariDataSource;
import javax.sql.DataSource;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;

/**
 * Explicitly declares the primary (application) datasource as @Primary so that
 * Spring Boot's DataSourceAutoConfiguration (which is @ConditionalOnMissingBean)
 * does not skip it when the secondary tmsDataSource bean is present.
 *
 * JPA, Hibernate schema validation, and the default JdbcTemplate all use this bean.
 */
@Configuration
public class PrimaryDataSourceConfig {

  @Bean
  @Primary
  public DataSource dataSource(
      @Value("${spring.datasource.url}") String url,
      @Value("${spring.datasource.username}") String username,
      @Value("${spring.datasource.password}") String password) {

    HikariConfig config = new HikariConfig();
    config.setJdbcUrl(url);
    config.setUsername(username);
    config.setPassword(password);
    config.setDriverClassName("org.postgresql.Driver");
    config.setPoolName("primary-pool");
    config.setMaximumPoolSize(5);   // reduced: cartography is lightly loaded
    config.setMinimumIdle(0);       // release idle connections back to PG promptly
    config.setConnectionTimeout(30_000);
    config.setIdleTimeout(120_000); // 2 min — return idle connections quickly
    config.setMaxLifetime(600_000);

    return new HikariDataSource(config);
  }
}
