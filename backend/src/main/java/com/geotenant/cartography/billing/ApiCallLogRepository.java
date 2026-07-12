package com.geotenant.cartography.billing;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

@Repository
public interface ApiCallLogRepository extends JpaRepository<ApiCallLog, Long> {

  List<ApiCallLog> findByTenantIdAndCalledAtBetweenOrderByCalledAtDesc(
      String tenantId, Instant from, Instant to);

  @Query("""
      SELECT a.callType, COUNT(a), SUM(a.costUnits)
      FROM ApiCallLog a
      WHERE a.tenantId = :tenantId
        AND a.calledAt BETWEEN :from AND :to
      GROUP BY a.callType
      """)
  List<Object[]> countByTypeForTenant(
      @Param("tenantId") String tenantId,
      @Param("from") Instant from,
      @Param("to") Instant to);

  @Query("""
      SELECT a.tenantId, a.callType, COUNT(a), SUM(a.costUnits)
      FROM ApiCallLog a
      WHERE a.calledAt BETWEEN :from AND :to
      GROUP BY a.tenantId, a.callType
      ORDER BY a.tenantId
      """)
  List<Object[]> countByTenantAndType(
      @Param("from") Instant from,
      @Param("to") Instant to);

  long countByTenantIdAndCalledAtBetween(String tenantId, Instant from, Instant to);

  @Query("""
      SELECT a.callType, COUNT(a), SUM(a.costUnits)
      FROM ApiCallLog a
      WHERE a.tenantId = :tenantId
      GROUP BY a.callType
      """)
  List<Object[]> countByTypeForTenantAllTime(@Param("tenantId") String tenantId);
}
