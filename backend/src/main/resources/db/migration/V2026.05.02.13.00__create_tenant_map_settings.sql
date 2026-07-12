CREATE TABLE IF NOT EXISTS tenant_map_settings (
  tenant_id VARCHAR(128) PRIMARY KEY,
  enabled BOOLEAN NOT NULL,
  google_maps_js_api_key_encrypted VARCHAR(2048) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);
