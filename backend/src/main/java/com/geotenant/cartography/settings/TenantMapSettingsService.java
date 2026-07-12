package com.geotenant.cartography.settings;

import com.geotenant.cartography.api.dto.MapsClientConfigDto;
import com.geotenant.cartography.api.dto.TenantMapSettingsDto;
import com.geotenant.cartography.config.CartographyDefaultsProperties;
import com.geotenant.cartography.security.TextCryptoService;
import java.time.OffsetDateTime;
import lombok.RequiredArgsConstructor;
import org.apache.commons.lang3.StringUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class TenantMapSettingsService {

  private final TenantMapSettingsRepository repository;
  private final CartographyDefaultsProperties defaults;
  private final TextCryptoService cryptoService;

  @Transactional(readOnly = true)
  public MapsClientConfigDto getClientConfig(String tenantId) {
    TenantMapSettingsEntity settings = findOrDefault(tenantId);
    String key = cryptoService.decrypt(settings.getGoogleMapsJavascriptApiKeyEncrypted());
    return new MapsClientConfigDto(
        tenantId,
        settings.isEnabled(),
        settings.isEnabled() ? key : "");
  }

  @Transactional(readOnly = true)
  public TenantMapSettingsDto getTenantSettings(String tenantId) {
    TenantMapSettingsEntity settings = findOrDefault(tenantId);
    return toDto(settings);
  }

  @Transactional
  public TenantMapSettingsDto upsertTenantSettings(String tenantId, TenantMapSettingsDto dto) {
    TenantMapSettingsEntity settings =
        repository.findById(tenantId).orElseGet(() -> newEntity(tenantId));
    settings.setEnabled(dto.enabled());
    settings.setGoogleMapsJavascriptApiKeyEncrypted(
        cryptoService.encrypt(StringUtils.defaultString(dto.googleMapsJavascriptApiKey())));
    settings.setUpdatedAt(OffsetDateTime.now());
    return toDto(repository.save(settings));
  }

  @Transactional
  public TenantMapSettingsDto bootstrapTenant(String tenantId) {
    if (repository.existsById(tenantId)) {
      return getTenantSettings(tenantId);
    }
    TenantMapSettingsEntity entity = newEntity(tenantId);
    return toDto(repository.save(entity));
  }

  /**
   * Returns the persisted settings or a transient default entity (NOT saved).
   * Read paths must not write — persistence happens only via {@code upsert}/{@code bootstrap}.
   */
  private TenantMapSettingsEntity findOrDefault(String tenantId) {
    return repository.findById(tenantId).orElseGet(() -> newEntity(tenantId));
  }

  private TenantMapSettingsEntity newEntity(String tenantId) {
    OffsetDateTime now = OffsetDateTime.now();
    TenantMapSettingsEntity entity = new TenantMapSettingsEntity();
    entity.setTenantId(tenantId);
    entity.setEnabled(defaults.enabled());
    entity.setGoogleMapsJavascriptApiKeyEncrypted(
        cryptoService.encrypt(StringUtils.defaultString(defaults.googleMapsJavascriptApiKey())));
    entity.setCreatedAt(now);
    entity.setUpdatedAt(now);
    return entity;
  }

  private TenantMapSettingsDto toDto(TenantMapSettingsEntity entity) {
    return new TenantMapSettingsDto(
        entity.getTenantId(),
        entity.isEnabled(),
        cryptoService.decrypt(entity.getGoogleMapsJavascriptApiKeyEncrypted()));
  }
}
