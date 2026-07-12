import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import {
  BarChart3, RefreshCw, ChevronLeft, ChevronRight,
  MapPin, Navigation, RotateCcw, Euro, TrendingUp, Shield, Download,
} from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getBillingSummary, getAllTenantsBilling } from '../../api/endpoints';
import { useAuthStore } from '../../store/useAuthStore';
import { Spinner } from '../ui/Spinner';
import { downloadTenantInvoice, downloadAdminReport } from '../../lib/invoicePdf';
import type { BillingSummary } from '../../api/types';

const NAVY = '#002060';

function monthLabel(ym: string) {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m) - 1).toLocaleString('fr-FR', { month: 'long', year: 'numeric' });
}
function shiftMonth(ym: string, delta: number) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(y, m - 1 + delta);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
const eur = (n: number) => `${n.toFixed(2)} €`;

function UsageBar({ value, max, color }: { value: number; max: number; color: string }) {
  const pct = max > 0 ? Math.max(2, (value / max) * 100) : 0;
  return (
    <div className="w-full rounded-full h-1.5 overflow-hidden" style={{ background: 'rgba(0,32,96,0.10)' }}>
      <div className={`h-full rounded-full ${color}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

/** Admin row — backend is the single source of truth for price/cost/margin. */
function TenantBillingCard({ row }: { row: BillingSummary }) {
  const { t } = useTranslation();
  return (
    <div className="rounded-xl p-3 space-y-2" style={{ background: '#F5F8FD', border: '1px solid rgba(0,32,96,0.10)' }}>
      <div className="flex items-center justify-between">
        <code className="text-xs font-mono text-tms-blue">{row.tenantId}</code>
        <span className="text-sm font-bold text-slate-200">{eur(row.tenantPriceEur)}</span>
      </div>
      <div className="flex gap-3 text-xs text-slate-500">
        <span>{row.geocodeCalls} {t('billing.geocodeCalls')}</span>
        <span>{row.reverseGeocodeCalls} {t('billing.reverseCalls')}</span>
        <span>{row.routeCalls} {t('billing.routeCalls')}</span>
        <span className="ml-auto font-medium" style={{ color: row.marginEur >= 0 ? '#16794C' : '#C0432B' }}>
          marge {eur(row.marginEur)}
        </span>
      </div>
    </div>
  );
}

export function BillingPanel() {
  const { t } = useTranslation();
  const { role, tenantId, tenantName } = useAuthStore();
  const [month, setMonth] = useState(currentMonth());

  const isAdmin = role === 'admin';
  const isTenant = role === 'tenant';

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['billing-summary', tenantId, month],
    queryFn: () => getBillingSummary(month),
    enabled: isTenant && !!tenantId,
  });

  const { data: allDataRaw, isLoading: allLoading } = useQuery({
    queryKey: ['billing-all', month],
    queryFn: () => getAllTenantsBilling(month),
    enabled: isAdmin,
  });

  const allData = allDataRaw?.filter((r) => r.tenantId !== 'default');

  const maxCalls = data ? Math.max(data.geocodeCalls, data.reverseGeocodeCalls, data.routeCalls, 1) : 1;

  const sum = (f: (r: BillingSummary) => number) => (allData ?? []).reduce((a, r) => a + f(r), 0);
  const totalRevenue = sum((r) => r.tenantPriceEur);
  const totalCost    = sum((r) => r.googleCostEur);
  const totalMargin  = sum((r) => r.marginEur);

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-2 mb-1">
        <BarChart3 size={16} style={{ color: NAVY }} />
        <div className="flex-1">
          <h2 className="text-sm font-semibold text-slate-200">{t('billing.title')}</h2>
          <p className="text-[10px] text-slate-500">{t('billing.subtitle')}</p>
        </div>
        {(isTenant || isAdmin) && (
          <button className="btn-ghost py-1 px-2" onClick={() => refetch()} disabled={isLoading}>
            <RefreshCw size={12} className={isLoading ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {/* Month selector */}
      <div className="flex items-center gap-2">
        <button className="btn-ghost p-1.5" onClick={() => setMonth(shiftMonth(month, -1))}>
          <ChevronLeft size={14} />
        </button>
        <span className="flex-1 text-center text-xs font-medium text-slate-300 capitalize">{monthLabel(month)}</span>
        <button className="btn-ghost p-1.5" onClick={() => setMonth(shiftMonth(month, 1))} disabled={month >= currentMonth()}>
          <ChevronRight size={14} />
        </button>
      </div>

      {/* ─── ADMIN VIEW ─── */}
      {isAdmin && (
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <Shield size={13} style={{ color: NAVY }} />
            <p className="text-xs font-semibold text-slate-300">{t('billing.adminView')}</p>
          </div>

          {allLoading && <div className="flex justify-center py-6"><Spinner size={20} /></div>}
          {allData && allData.length === 0 && <p className="text-xs text-slate-600 text-center py-4">{t('billing.noData')}</p>}

          {allData && allData.length > 0 && (
            <>
              <div className="space-y-2">
                {allData.map((r) => <TenantBillingCard key={r.tenantId} row={r} />)}
              </div>

              {/* Totals: revenue / Google cost / margin */}
              <div className="panel-section space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Euro size={14} style={{ color: NAVY }} />
                    <span className="text-xs font-semibold" style={{ color: NAVY }}>{t('billing.totalRevenue')}</span>
                  </div>
                  <span className="text-base font-bold" style={{ color: NAVY }}>{eur(totalRevenue)}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Coût Google</span>
                  <span className="font-mono text-slate-400">{eur(totalCost)}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Marge nette</span>
                  <span className="font-mono font-semibold" style={{ color: totalMargin >= 0 ? '#16794C' : '#C0432B' }}>
                    {eur(totalMargin)}
                  </span>
                </div>
              </div>

              <button
                className="btn-primary w-full"
                onClick={() => downloadAdminReport(allData, monthLabel(month), month)}
              >
                <Download size={14} /> Télécharger le rapport (PDF)
              </button>
            </>
          )}
        </div>
      )}

      {/* ─── TENANT VIEW ─── */}
      {isTenant && (
        <>
          {isLoading && <div className="flex justify-center py-6"><Spinner size={20} /></div>}

          {error && (
            <div className="rounded-lg p-3" style={{ background: 'rgba(192,67,43,0.08)', border: '1px solid rgba(192,67,43,0.22)' }}>
              <p className="text-xs text-accent-red">{(error as Error).message}</p>
            </div>
          )}

          {data && (
            <>
              {/* Bill summary */}
              <div className="panel-section space-y-3">
                <p className="section-title">Montant facturé</p>
                <div className="flex items-end gap-3">
                  <p className="text-2xl font-bold text-slate-100">{eur(data.tenantPriceEur)}</p>
                  <div className="flex-1 text-right">
                    <span className="badge-info"><TrendingUp size={10} />{data.totalCalls} appels</span>
                  </div>
                </div>
                <button
                  className="btn-primary w-full"
                  onClick={() => downloadTenantInvoice(data, tenantName ?? tenantId ?? '', monthLabel(month))}
                >
                  <Download size={14} /> Télécharger ma facture (PDF)
                </button>
              </div>

              {/* Breakdown (counts) */}
              <div className="panel-section space-y-3">
                <p className="section-title">Détail des appels</p>
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><MapPin size={12} className="text-accent-teal" /><span className="text-xs text-slate-400">Géocodage</span></div>
                      <span className="text-xs font-mono text-slate-300">{data.geocodeCalls}</span>
                    </div>
                    <UsageBar value={data.geocodeCalls} max={maxCalls} color="bg-accent-teal" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><RotateCcw size={12} className="text-accent-blue" /><span className="text-xs text-slate-400">Géocodage inverse</span></div>
                      <span className="text-xs font-mono text-slate-300">{data.reverseGeocodeCalls}</span>
                    </div>
                    <UsageBar value={data.reverseGeocodeCalls} max={maxCalls} color="bg-accent-blue" />
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2"><Navigation size={12} className="text-accent-purple" /><span className="text-xs text-slate-400">Itinéraire</span></div>
                      <span className="text-xs font-mono text-slate-300">{data.routeCalls}</span>
                    </div>
                    <UsageBar value={data.routeCalls} max={maxCalls} color="bg-accent-purple" />
                  </div>
                </div>
              </div>

              {data.totalCalls === 0 && (
                <div className="flex flex-col items-center py-4 gap-2 text-center">
                  <p className="text-xs text-slate-500">Aucun appel API enregistré pour cette période</p>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Not authenticated */}
      {role === 'none' && (
        <div className="flex items-center gap-2 rounded-lg p-3" style={{ background: 'rgba(0,32,96,0.05)', border: '1px solid rgba(0,32,96,0.14)' }}>
          <p className="text-xs" style={{ color: NAVY }}>{t('billing.notAuthenticated')}</p>
        </div>
      )}
    </div>
  );
}
