import { useState, useEffect } from 'react';
import { Settings, Save, RefreshCw, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { getTenantSettings, updateTenantSettings } from '../../api/endpoints';
import { useAuthStore } from '../../store/useAuthStore';
import { Spinner } from '../ui/Spinner';

export function SettingsPanel() {
  const { tenantId: token } = useAuthStore();
  const qc = useQueryClient();

  const [apiKey, setApiKey] = useState('');
  const [tenantName, setTenantName] = useState('');
  const [enabled, setEnabled] = useState(true);
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: ['tenant-settings'],
    queryFn: getTenantSettings,
    enabled: !!token,
  });

  useEffect(() => {
    if (data) {
      setApiKey(data.googleMapsApiKey ?? '');
      setTenantName(data.tenantName ?? '');
      setEnabled(data.enabled);
    }
  }, [data]);

  const { mutate, isPending } = useMutation({
    mutationFn: () =>
      updateTenantSettings({
        googleMapsApiKey: apiKey || null,
        tenantName: tenantName || null,
        enabled,
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tenant-settings'] });
      qc.invalidateQueries({ queryKey: ['client-config'] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2500);
    },
  });

  if (!token) {
    return (
      <div className="flex flex-col items-center gap-3 py-8 text-center animate-fade-in">
        <div className="w-12 h-12 rounded-full bg-panel-surface border border-panel-border flex items-center justify-center">
          <Settings size={20} className="text-slate-500" />
        </div>
        <p className="text-xs text-slate-500">Authenticate to manage tenant settings</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <Settings size={16} className="text-slate-400" />
        <h2 className="text-sm font-semibold text-slate-200">Tenant Settings</h2>
        <button className="ml-auto btn-ghost py-1 px-2" onClick={() => qc.invalidateQueries({ queryKey: ['tenant-settings'] })}>
          <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
        </button>
      </div>

      {isLoading && (
        <div className="flex items-center gap-2 text-xs text-slate-500 py-4 justify-center">
          <Spinner size={14} /> Loading settings...
        </div>
      )}

      {error && (
        <div className="panel-section border-accent-red/30">
          <div className="flex items-center gap-2">
            <XCircle size={13} className="text-accent-red" />
            <p className="text-xs text-accent-red">Failed to load settings</p>
          </div>
        </div>
      )}

      {(data || !isLoading) && (
        <>
          {data && (
            <div className="panel-section space-y-2">
              <p className="section-title">Current Tenant</p>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Tenant ID</span>
                <code className="text-xs font-mono text-accent-teal">{data.tenantId}</code>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">Status</span>
                {data.enabled ? (
                  <span className="badge-success"><CheckCircle2 size={10} /> Active</span>
                ) : (
                  <span className="badge-error"><XCircle size={10} /> Inactive</span>
                )}
              </div>
            </div>
          )}

          <div className="panel-section space-y-3">
            <p className="section-title">Configuration</p>

            <div>
              <label className="field-label">Tenant Name</label>
              <input
                className="input-base"
                placeholder="My Company"
                value={tenantName}
                onChange={(e) => setTenantName(e.target.value)}
              />
            </div>

            <div>
              <label className="field-label">Google Maps API Key</label>
              <div className="relative">
                <input
                  className="input-base font-mono text-xs pr-8"
                  type={showKey ? 'text' : 'password'}
                  placeholder="AIza..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
                <button
                  className="absolute top-1/2 -translate-y-1/2 right-2.5 text-slate-500 hover:text-slate-300 transition-colors"
                  onClick={() => setShowKey((v) => !v)}
                >
                  {showKey ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
              </div>
              <p className="text-xs text-slate-600 mt-1">
                Required for geocoding, reverse geocoding and road routing
              </p>
            </div>

            <div className="flex items-center justify-between py-1">
              <div>
                <p className="text-xs font-medium text-slate-300">Enable Maps</p>
                <p className="text-xs text-slate-600">Allow cartography features for this tenant</p>
              </div>
              <button
                className={`w-10 h-5 rounded-full relative transition-colors ${enabled ? 'bg-accent-blue' : 'bg-slate-700'}`}
                onClick={() => setEnabled((v) => !v)}
              >
                <div
                  className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${enabled ? 'right-0.5' : 'left-0.5'}`}
                />
              </button>
            </div>
          </div>

          <button
            className={`btn-primary w-full ${saved ? 'bg-accent-green hover:bg-accent-green' : ''}`}
            onClick={() => mutate()}
            disabled={isPending}
          >
            {isPending ? (
              <><Spinner size={14} /> Saving...</>
            ) : saved ? (
              <><CheckCircle2 size={14} /> Saved!</>
            ) : (
              <><Save size={14} /> Save Settings</>
            )}
          </button>
        </>
      )}
    </div>
  );
}
