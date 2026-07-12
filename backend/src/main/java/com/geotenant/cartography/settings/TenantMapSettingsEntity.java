package com.geotenant.cartography.settings;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.OffsetDateTime;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "tenant_map_settings")
@Getter
@Setter
public class TenantMapSettingsEntity {

  @Id
  @Column(name = "tenant_id", nullable = false, updatable = false, length = 128)
  private String tenantId;

  @Column(name = "enabled", nullable = false)
  private boolean enabled;

  @Column(name = "google_maps_js_api_key_encrypted", nullable = false, length = 2048)
  private String googleMapsJavascriptApiKeyEncrypted;

  @Column(name = "created_at", nullable = false)
  private OffsetDateTime createdAt;

  @Column(name = "updated_at", nullable = false)
  private OffsetDateTime updatedAt;
}
