package com.geotenant.cartography.billing;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;

@Entity
@Table(name = "api_call_log")
@Getter
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ApiCallLog {

  @Id
  @GeneratedValue(strategy = GenerationType.IDENTITY)
  private Long id;

  @Column(name = "tenant_id", nullable = false)
  private String tenantId;

  @Enumerated(EnumType.STRING)
  @Column(name = "call_type", nullable = false)
  private CallType callType;

  @Column(name = "called_at", nullable = false)
  private Instant calledAt;

  @Column(name = "success", nullable = false)
  private boolean success;

  @Column(name = "response_time_ms")
  private Integer responseTimeMs;

  @Column(name = "cost_units", nullable = false)
  private int costUnits;
}
