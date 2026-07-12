import { useState } from 'react';
import { Truck, MapPin, Search, Globe } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import { getCarrierLocations } from '../../api/endpoints';
import { useMapStore } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Spinner } from '../ui/Spinner';
import type { CarrierLocation } from '../../api/types';

function Toggle({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className="w-9 h-5 rounded-full relative transition-colors shrink-0"
      style={{ background: value ? '#002060' : 'rgba(0,32,96,0.16)' }}
      onClick={() => onChange(!value)}
    >
      <div className={`absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all ${value ? 'right-0.5' : 'left-0.5'}`} />
    </button>
  );
}

export function CarriersPanel() {
  const { tenantId } = useAuthStore();
  const { showCarrierLocations, setShowCarrierLocations, setMapView } = useMapStore();
  const [search, setSearch] = useState('');
  const [filterCountry, setFilterCountry] = useState('');

  const { data, isLoading, error } = useQuery({
    queryKey: ['carrier-locations', tenantId],
    queryFn: getCarrierLocations,
    staleTime: 10 * 60_000,
  });

  const countries = [...new Set((data ?? []).map((c) => c.countryCode?.toUpperCase()).filter(Boolean))].sort();

  const filtered = (data ?? []).filter((c) => {
    const matchSearch = !search || c.city?.toLowerCase().includes(search.toLowerCase());
    const matchCountry = !filterCountry || c.countryCode?.toUpperCase() === filterCountry;
    return matchSearch && matchCountry;
  });

  const totalCarriers = (data ?? []).reduce((sum, c) => sum + c.carrierCount, 0);
  const topCity = data?.[0];

  const flyTo = (loc: CarrierLocation) => {
    setMapView({ lat: loc.latitude, lng: loc.longitude }, 8);
  };

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {/* Layer toggle */}
      <div className="panel-section flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin size={13} style={{ color: '#002060' }} />
          <p className="text-xs font-medium text-slate-300">Afficher sur la carte</p>
        </div>
        <Toggle value={showCarrierLocations} onChange={setShowCarrierLocations} />
      </div>

      {isLoading && (
        <div className="flex justify-center py-8"><Spinner size={20} /></div>
      )}

      {error && (
        <div className="panel-section border-accent-red/30">
          <p className="text-xs text-accent-red">{(error as Error).message}</p>
        </div>
      )}

      {data && (
        <>
          {/* Summary stats */}
          <div className="panel-section grid grid-cols-2 gap-3">
            <div className="bg-panel-input rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-slate-100">{totalCarriers.toLocaleString()}</p>
              <p className="text-xs text-slate-500 mt-0.5">Transporteurs</p>
            </div>
            <div className="bg-panel-input rounded-lg p-3 text-center">
              <p className="text-xl font-bold text-slate-100">{data.length}</p>
              <p className="text-xs text-slate-500 mt-0.5">Villes</p>
            </div>
          </div>

          {/* Top city */}
          {topCity && (
            <div
              className="panel-section flex items-center gap-3 cursor-pointer hover:border-tms-orange/40 transition-colors"
              style={{ borderColor: 'rgba(0,32,96,0.18)', background: 'rgba(0,32,96,0.04)' }}
              onClick={() => flyTo(topCity)}
            >
              <div
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                style={{ background: 'rgba(0,32,96,0.10)' }}
              >
                <Truck size={14} style={{ color: '#002060' }} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-semibold text-slate-200 truncate">{topCity.city}</p>
                <p className="text-xs text-slate-500">{topCity.countryCode?.toUpperCase()} · Ville n°1</p>
              </div>
              <span className="text-sm font-bold shrink-0" style={{ color: '#002060' }}>
                {topCity.carrierCount}
              </span>
            </div>
          )}

          {/* Filters */}
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-600" />
              <input
                type="text"
                placeholder="Rechercher une ville…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="input-base pl-7 py-1.5 text-xs"
              />
            </div>
            {countries.length > 1 && (
              <div className="relative">
                <Globe size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-600" />
                <select
                  value={filterCountry}
                  onChange={(e) => setFilterCountry(e.target.value)}
                  className="input-base pl-7 py-1.5 text-xs pr-3"
                  style={{ width: '92px' }}
                >
                  <option value="">Tous</option>
                  {countries.map((c) => (
                    <option key={c} value={c!}>{c}</option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {/* City list */}
          <div className="panel-section space-y-1 p-2">
            {filtered.length === 0 && (
              <p className="text-xs text-slate-600 text-center py-3">Aucune ville trouvée</p>
            )}
            <div className="space-y-0.5 max-h-[320px] overflow-y-auto pr-1">
              {filtered.map((loc, i) => {
                const pct = data.length > 0
                  ? Math.max(4, (loc.carrierCount / (data[0]?.carrierCount ?? 1)) * 100)
                  : 4;
                return (
                  <button
                    key={`${loc.city}-${loc.countryCode}-${i}`}
                    className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg hover:bg-panel-border transition-colors text-left group"
                    onClick={() => flyTo(loc)}
                    title={`Centrer sur ${loc.city}`}
                  >
                    {/* Rank */}
                    <span className="text-[10px] font-mono text-slate-600 w-5 shrink-0 text-right">
                      {i + 1}
                    </span>

                    {/* Bar + city */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-slate-300 group-hover:text-slate-100 truncate">
                          {loc.city}
                        </span>
                        <span className="text-xs font-mono font-semibold ml-2 shrink-0" style={{ color: '#002060' }}>
                          {loc.carrierCount}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <div className="flex-1 h-1 bg-panel-input rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{ width: `${pct}%`, background: '#002060' }}
                          />
                        </div>
                        <span className="text-[10px] text-slate-600 shrink-0 w-6">
                          {loc.countryCode?.toUpperCase()}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
