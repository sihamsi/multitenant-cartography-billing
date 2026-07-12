import {
  CheckCircle2, XCircle, RefreshCw, LogOut, UserCircle2,
  Building2, Shield, ToggleLeft, ToggleRight, MapIcon,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '../../store/useAuthStore';
import {
  getClientConfig,
  getTenantSettingsAsAdmin,
  updateTenantEnabledAsAdmin,
  getTenantTotalAsAdmin,
} from '../../api/endpoints';
import { Spinner } from '../ui/Spinner';

/** The two tenants managed by this cartography platform */
const MANAGED_TENANTS = [
  { id: 'tenant-a', label: 'Tenant A', realm: 'tenant-a', db: 'tms_tenant_a' },
  { id: 'tenant-b', label: 'Tenant B', realm: 'tenant-b', db: 'tms_tenant_b' },
];

/* ─────────────────────────────────────── */
/*  Admin: per-tenant management card      */
/* ─────────────────────────────────────── */
function TenantManagementCard({
  tenantMeta,
}: {
  tenantMeta: typeof MANAGED_TENANTS[number];
}) {
  const { t } = useTranslation();
  const qc = useQueryClient();

  const { data: settings, isLoading } = useQuery({
    queryKey: ['admin-tenant-settings', tenantMeta.id],
    queryFn: () => getTenantSettingsAsAdmin(tenantMeta.id),
    retry: 1,
    staleTime: 30_000,
  });

  const { mutate: toggleEnabled, isPending } = useMutation({
    mutationFn: (enabled: boolean) => updateTenantEnabledAsAdmin(tenantMeta.id, enabled),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['admin-tenant-settings', tenantMeta.id] }),
  });

  /** All-time cumulative cost for this tenant. */
  const { data: total } = useQuery({
    queryKey: ['admin-tenant-total', tenantMeta.id],
    queryFn: () => getTenantTotalAsAdmin(tenantMeta.id),
    staleTime: 60_000,
  });

  const enabled = settings?.enabled ?? false;

  return (
    <div
      className="rounded-xl p-3 space-y-2.5"
      style={{ background: '#FFFFFF', border: '1px solid rgba(0,32,96,0.10)', boxShadow: '0 1px 2px rgba(15,27,51,0.04), 0 6px 16px -10px rgba(15,27,51,0.12)' }}
    >
      {/* Tenant header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div
            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
            style={{ background: 'rgba(0,32,96,0.07)', border: '1px solid rgba(0,32,96,0.18)' }}
          >
            <Building2 size={13} style={{ color: '#0A348A' }} />
          </div>
          <div>
            <p className="text-xs font-semibold text-slate-200">{tenantMeta.label}</p>
          </div>
        </div>

        {/* Enable / disable toggle */}
        {isLoading || isPending ? (
          <Spinner size={14} />
        ) : (
          <button
            onClick={() => toggleEnabled(!enabled)}
            className="flex items-center gap-1 text-xs transition-colors"
            style={{ color: enabled ? '#16794C' : '#94A3B8' }}
            title={enabled ? t('token.disable') : t('token.enable')}
          >
            {enabled
              ? <ToggleRight size={22} strokeWidth={1.8} />
              : <ToggleLeft  size={22} strokeWidth={1.8} />
            }
            <span className="text-[10px]">{enabled ? t('token.active') : t('token.inactive')}</span>
          </button>
        )}
      </div>

      {/* Status badge */}
      {settings && (
        <div className="flex items-center gap-1.5">
          <span
            className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
            style={enabled
              ? { background: 'rgba(22,121,76,0.10)', color: '#16794C', border: '1px solid rgba(22,121,76,0.25)' }
              : { background: 'rgba(100,116,139,0.10)', color: '#64748B', border: '1px solid rgba(100,116,139,0.22)' }
            }
          >
            {enabled ? t('token.cartographyEnabled') : t('token.cartographyDisabled')}
          </span>
        </div>
      )}

      {/* Usage stats — cumulative (all months) */}
      {total && total.totalCalls > 0 && (
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { label: 'Géocodage',  value: total.geocodeCalls,        color: '#002060' },
            { label: 'Reverse',    value: total.reverseGeocodeCalls, color: '#0A348A' },
            { label: 'Routes',     value: total.routeCalls,          color: '#3B5C9E' },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-lg px-2 py-1.5 text-center"
              style={{ background: '#F5F8FD', border: '1px solid rgba(0,32,96,0.10)' }}
            >
              <p className="text-[10px] text-slate-500 leading-tight">{s.label}</p>
              <p className="text-xs font-mono font-semibold" style={{ color: s.color }}>
                {s.value.toLocaleString()}
              </p>
            </div>
          ))}
        </div>
      )}

      {/* All-time cumulative cost for this tenant */}
      {total && (
        <div
          className="flex items-center justify-between rounded-lg px-2.5 py-1.5"
          style={{ background: 'rgba(0,32,96,0.05)', border: '1px solid rgba(0,32,96,0.12)' }}
        >
          <span className="text-[10px] text-slate-500">Coût total cumulé</span>
          <span className="text-xs font-bold" style={{ color: '#002060' }}>
            {total.tenantPriceEur.toFixed(2)} €
          </span>
        </div>
      )}
    </div>
  );
}

/* ─────────────────────────────────────── */
/*  Main panel                             */
/* ─────────────────────────────────────── */
export function TokenPanel() {
  const { t } = useTranslation();
  const { role, tenantId, tenantName, adminEmail, logout } = useAuthStore();

  const isAdmin  = role === 'admin';
  const isTenant = role === 'tenant';

  /* Backend connectivity (tenant only) */
  const { data: config, isLoading, error, refetch } = useQuery({
    queryKey: ['client-config', tenantId],
    queryFn: getClientConfig,
    enabled: isTenant && !!tenantId,
    retry: 1,
  });


  return (
    <div className="flex flex-col gap-4 animate-fade-in">

      {/* ── ADMIN VIEW ── */}
      {isAdmin && (
        <>
          {/* Admin identity */}
          <div className="flex items-center gap-2 mb-1">
            <Shield size={15} style={{ color: '#002060' }} />
            <h2 className="text-sm font-semibold text-slate-200">{t('token.adminTitle')}</h2>
          </div>

          <div
            className="rounded-xl px-3 py-2.5 space-y-2"
            style={{ background: 'rgba(0,32,96,0.05)', border: '1px solid rgba(0,32,96,0.14)' }}
          >
            {/* Email row */}
            <div className="flex items-center gap-2 min-w-0">
              <MapIcon size={13} className="shrink-0" style={{ color: '#002060' }} />
              <div className="flex flex-col min-w-0 flex-1">
                <span className="text-[10px] text-slate-500 leading-none mb-0.5">{t('token.administrator')}</span>
                <span className="text-xs font-mono text-slate-300 truncate">{adminEmail}</span>
              </div>
            </div>
            {/* Logout button */}
            <button
              onClick={logout}
              className="w-full flex items-center justify-center gap-2 rounded-lg py-1.5 text-xs font-medium transition-colors"
              style={{ background: 'rgba(192,67,43,0.08)', border: '1px solid rgba(192,67,43,0.25)', color: '#C0432B' }}
            >
              <LogOut size={12} />
              {t('token.logout')}
            </button>
          </div>

          {/* Tenant management cards */}
          <div className="space-y-2.5">
            <p
              className="text-[10px] font-semibold tracking-wider uppercase"
              style={{ color: 'rgba(148,163,184,0.6)' }}
            >
              {t('token.activeTenants')}
            </p>
            {MANAGED_TENANTS.map((t) => (
              <TenantManagementCard key={t.id} tenantMeta={t} />
            ))}
          </div>
        </>
      )}

      {/* ── TENANT VIEW ── */}
      {isTenant && (
        <>
          <div className="flex items-center gap-2 mb-1">
            <UserCircle2 size={16} className="text-accent-blue" />
            <h2 className="text-sm font-semibold text-slate-200">{t('token.myAccess')}</h2>
          </div>

          <div className="panel-section space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-500">{t('token.tenant')}</span>
              <code className="text-sm font-mono text-accent-teal bg-accent-teal/10 px-2 py-0.5 rounded">
                {tenantId}
              </code>
            </div>

            {tenantName && (
              <div className="flex items-center justify-between">
                <span className="text-xs text-slate-500">{t('token.realm')}</span>
                <span className="text-xs text-slate-300">{tenantName}</span>
              </div>
            )}

            {/* Cartography service status (reflects connectivity too) */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">{t('token.cartographyService')}</span>
                <button className="btn-ghost py-0.5 px-1" onClick={() => refetch()} disabled={isLoading}>
                  <RefreshCw size={11} className={isLoading ? 'animate-spin' : ''} />
                </button>
              </div>
              {isLoading ? (
                <span className="badge-info flex items-center gap-1"><Spinner size={10} /> {t('token.connecting')}</span>
              ) : error ? (
                <span className="badge-error flex items-center gap-1"><XCircle size={10} /> {t('token.unreachable')}</span>
              ) : config ? (
                config.enabled ? (
                  <span className="badge-success flex items-center gap-1"><CheckCircle2 size={10} /> {t('token.active')}</span>
                ) : (
                  <span className="badge-error flex items-center gap-1"><XCircle size={10} /> {t('token.inactive')}</span>
                )
              ) : null}
            </div>

            {error && (
              <div
                className="flex items-start gap-2 rounded-lg p-3"
                style={{ background: 'rgba(192,67,43,0.08)', border: '1px solid rgba(192,67,43,0.22)' }}
              >
                <XCircle size={13} className="text-accent-red shrink-0 mt-0.5" />
                <p className="text-xs text-accent-red break-all">{(error as Error).message}</p>
              </div>
            )}

            <button
              className="w-full btn-secondary text-xs py-2 flex items-center justify-center gap-2 text-accent-red hover:text-accent-red"
              onClick={logout}
            >
              <LogOut size={13} />
              {t('token.logout')}
            </button>
          </div>
        </>
      )}

      {/* Safety fallback (should not appear) */}
      {role === 'none' && (
        <div className="flex flex-col items-center gap-3 py-6 text-center">
          <UserCircle2 size={28} className="text-slate-600" />
          <p className="text-xs text-slate-500">{t('token.notAuthenticated')}</p>
        </div>
      )}
    </div>
  );
}
