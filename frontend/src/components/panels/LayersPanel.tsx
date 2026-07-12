import { Check, Building2, Truck, Radio } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useMapStore, GoogleMapType } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import { getPartyLocations, getCarrierLocations } from '../../api/endpoints';
import { Spinner } from '../ui/Spinner';

interface MapTypeOption {
  id: GoogleMapType;
  name: string;
  description: string;
  preview: string;
}

const MAP_TYPES: MapTypeOption[] = [
  { id: 'roadmap',   name: 'Plan',      description: 'Carte routière', preview: '🗺️' },
  { id: 'satellite', name: 'Satellite', description: 'Vue aérienne',   preview: '🛰️' },
];

function Toggle({ value, onChange, color = '#002060' }: { value: boolean; onChange: (v: boolean) => void; color?: string }) {
  return (
    <button
      className="w-9 h-5 rounded-full relative transition-colors shrink-0"
      style={{ background: value ? color : 'rgba(0,32,96,0.12)', border: '1px solid rgba(0,32,96,0.18)' }}
      onClick={() => onChange(!value)}
    >
      <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${value ? 'right-0.5' : 'left-0.5'}`} />
    </button>
  );
}

export function LayersPanel() {
  const { t } = useTranslation();
  const {
    activeMapType, setActiveMapType,
    showCompanyLocations, setShowCompanyLocations,
    showCarrierLocations, setShowCarrierLocations,
    showTrafficLayer, setShowTrafficLayer,
  } = useMapStore();

  const { tenantId, role } = useAuthStore();
  const isAdmin = role === 'admin';

  const { data: partyData, isLoading: partyLoading } = useQuery({
    queryKey: ['party-locations', tenantId],
    queryFn: getPartyLocations,
    enabled: !!tenantId && showCompanyLocations,
    staleTime: 5 * 60_000,
  });

  const { isLoading: carriersLoading } = useQuery({
    queryKey: ['carrier-locations', tenantId],
    queryFn: getCarrierLocations,
    enabled: showCarrierLocations,
    staleTime: 10 * 60_000,
  });

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* ── Google Maps types ── */}
      <div className="panel-section space-y-1.5">
        <p className="section-title">{t('layers.mapType')}</p>
        {MAP_TYPES.map((type) => (
          <button
            key={type.id}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg border transition-all text-left ${
              activeMapType === type.id
                ? 'text-slate-200'
                : 'text-slate-400 hover:text-slate-300'
            }`}
            style={activeMapType === type.id
              ? { background: 'rgba(0,32,96,0.08)', borderColor: 'rgba(0,32,96,0.30)' }
              : { background: '#F5F8FD', borderColor: 'rgba(0,32,96,0.12)' }
            }
            onClick={() => setActiveMapType(type.id)}
          >
            <span className="text-base leading-none">{type.preview}</span>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-medium">{type.name}</p>
              <p className="text-xs text-slate-600">{type.description}</p>
            </div>
            {activeMapType === type.id && (
              <Check size={13} style={{ color: '#002060' }} className="shrink-0" />
            )}
          </button>
        ))}
      </div>

      {/* ── Overlays ── */}
      <div className="panel-section space-y-3">
        <p className="section-title">{t('layers.overlays')}</p>

        {/* Traffic — always visible */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Radio size={13} className="text-accent-red" />
            <div>
              <p className="text-xs font-medium text-slate-300">{t('layers.traffic')}</p>
              <p className="text-xs text-slate-600">{t('layers.trafficDesc')}</p>
            </div>
          </div>
          <Toggle value={showTrafficLayer} onChange={setShowTrafficLayer} color="#C0432B" />
        </div>

        {/* Tenant-specific overlays — hidden for admin */}
        {!isAdmin && (
          <>
            <div style={{ height: '1px', background: '#e2e8f0' }} />

            {/* Client locations */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Building2 size={13} style={{ color: '#0A348A' }} />
                  <div>
                    <p className="text-xs font-medium text-slate-300">{t('layers.clientLocations')}</p>
                    <p className="text-xs text-slate-600">{t('layers.clientLocationsDesc')}</p>
                  </div>
                </div>
                <Toggle value={showCompanyLocations} onChange={setShowCompanyLocations} color="#0A348A" />
              </div>
              {showCompanyLocations && (
                <div className="pl-5 flex items-center gap-2">
                  {partyLoading
                    ? <><Spinner size={11} /><span className="text-xs text-slate-500">{t('layers.loading')}</span></>
                    : partyData
                    ? <span className="badge-info">{partyData.length} {t('layers.cities')}</span>
                    : null}
                </div>
              )}
            </div>

            {/* Carrier locations */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Truck size={13} style={{ color: '#002060' }} />
                  <div>
                    <p className="text-xs font-medium text-slate-300">{t('layers.carriers')}</p>
                    <p className="text-xs text-slate-600">{t('layers.carriersDesc')}</p>
                  </div>
                </div>
                <Toggle value={showCarrierLocations} onChange={setShowCarrierLocations} />
              </div>
              {showCarrierLocations && carriersLoading && (
                <div className="pl-5 flex items-center gap-2">
                  <Spinner size={11} /><span className="text-xs text-slate-500">{t('layers.loading')}</span>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
