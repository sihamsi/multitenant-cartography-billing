import { useMemo, useState } from 'react';
import { Search, ArrowRight, RotateCcw, Navigation, Truck, MapPin } from 'lucide-react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { getTransports, getRoutePolyline, getCarrierLocations } from '../../api/endpoints';
import { useMapStore } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Spinner } from '../ui/Spinner';
import type { Transport } from '../../api/types';

const NAVY = '#002060';

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function TransportDemoPanel() {
  const { tenantId } = useAuthStore();
  const {
    setRouteData, routeData, setMapView,
    setShowCarrierLocations, highlightedCarrier, setHighlightedCarrier,
  } = useMapStore();

  const { data: transports, isLoading } = useQuery({
    queryKey: ['transports', tenantId],
    queryFn: getTransports,
    enabled: !!tenantId,
    staleTime: 5 * 60_000,
  });

  // Carrier hubs (for the "nearest carrier to pickup" assignment helper).
  const { data: carriers } = useQuery({
    queryKey: ['carrier-locations', tenantId],
    queryFn: getCarrierLocations,
    enabled: !!tenantId,
    staleTime: 10 * 60_000,
  });

  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<Transport | null>(null);

  const list = useMemo(() => transports ?? [], [transports]);
  const filtered = useMemo(() => {
    if (!filter.trim()) return list;
    const f = filter.toLowerCase();
    return list.filter((t) =>
      (t.originCity ?? '').toLowerCase().includes(f) ||
      (t.destCity ?? '').toLowerCase().includes(f) ||
      (t.carrierName ?? '').toLowerCase().includes(f) ||
      (t.reference ?? '').toLowerCase().includes(f));
  }, [list, filter]);

  // Nearest carrier hubs to the selected transport's origin (pickup).
  const nearestCarriers = useMemo(() => {
    if (!selected || !carriers) return [];
    return carriers
      .map((c) => ({ ...c, dist: haversineKm(selected.originLat, selected.originLng, c.latitude, c.longitude) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5);
  }, [selected, carriers]);

  const routeMut = useMutation({
    mutationFn: (t: Transport) => getRoutePolyline({
      originLatitude: t.originLat, originLongitude: t.originLng,
      destinationLatitude: t.destLat, destinationLongitude: t.destLng,
    }),
    onSuccess: (data, t) => {
      if (data.found && data.points.length >= 2) {
        setRouteData({
          origin: { lat: t.originLat, lng: t.originLng },
          destination: { lat: t.destLat, lng: t.destLng },
          points: data.points.map((p) => ({ lat: p.latitude, lng: p.longitude })),
          isStraightLine: data.fallbackStraightLine,
          distanceKm: data.distanceMeters != null ? data.distanceMeters / 1000 : undefined,
          durationMin: data.durationSeconds != null ? Math.round(data.durationSeconds / 60) : undefined,
        });
        setMapView({ lat: t.originLat, lng: t.originLng }, 6);
      }
    },
  });

  function show(t: Transport) {
    setSelected(t);
    routeMut.mutate(t);
  }
  function highlightCarrier(c: { latitude: number; longitude: number }) {
    setShowCarrierLocations(true);
    setHighlightedCarrier({ lat: c.latitude, lng: c.longitude });
    setMapView({ lat: c.latitude, lng: c.longitude }, 9);
  }
  function clearAll() {
    setRouteData(null);
    setSelected(null);
    setHighlightedCarrier(null);
  }

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {!tenantId && (
        <div className="bg-accent-amber/10 border border-accent-amber/20 rounded-lg p-3">
          <p className="text-xs text-accent-amber">Connecte-toi à un tenant pour charger les transports.</p>
        </div>
      )}

      {isLoading && <div className="flex justify-center py-6"><Spinner size={20} /></div>}

      {transports && transports.length === 0 && (
        <p className="text-xs text-slate-500">Aucun transport géolocalisable pour ce tenant.</p>
      )}

      {transports && transports.length > 0 && (
        <>
          {/* Selected transport sheet */}
          {selected && (
            <div className="panel-section space-y-3 animate-fade-in" style={{ borderColor: 'rgba(0,32,96,0.18)' }}>
              {/* Route */}
              <div className="flex items-center gap-2 text-xs">
                <span className="text-slate-300 truncate font-medium">{selected.originCity}</span>
                <ArrowRight size={11} className="text-slate-500 shrink-0" />
                <span className="text-slate-300 truncate font-medium">{selected.destCity}</span>
              </div>

              {/* Distance / duration */}
              {routeData && (
                <div className="grid grid-cols-3 gap-2 text-xs">
                  {routeData.distanceKm != null && (
                    <div><p className="text-slate-500">Distance</p><p className="text-slate-200 font-mono">{routeData.distanceKm.toFixed(0)} km</p></div>
                  )}
                  {routeData.durationMin != null && (
                    <div><p className="text-slate-500">Durée</p><p className="text-slate-200 font-mono">
                      {routeData.durationMin >= 60 ? `${Math.floor(routeData.durationMin / 60)}h${String(routeData.durationMin % 60).padStart(2, '0')}` : `${routeData.durationMin} min`}
                    </p></div>
                  )}
                  <div><p className="text-slate-500">Type</p><p className={routeData.isStraightLine ? 'text-accent-amber' : 'text-accent-green'}>{routeData.isStraightLine ? 'Ligne droite' : 'Routier'}</p></div>
                </div>
              )}

              {/* Carrier + price (real TMS data) */}
              {(() => {
                const isAssigned = !!selected.carrierName;
                return (
                  <div
                    className="flex items-center justify-between rounded-lg px-3 py-2"
                    style={{ background: 'rgba(0,32,96,0.05)', border: '1px solid rgba(0,32,96,0.12)' }}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Truck size={13} style={{ color: NAVY }} className="shrink-0" />
                      <div className="min-w-0">
                        <p className="text-[10px] text-slate-500 leading-none">
                          {isAssigned ? 'Transporteur assigné' : 'Aucun transporteur · à affecter'}
                        </p>
                        <p className="text-xs font-medium text-slate-200 truncate">
                          {selected.carrierName || 'En attente de choix final'}
                        </p>
                      </div>
                    </div>
                    {isAssigned && selected.carrierPrice != null && selected.carrierPrice > 0 && (
                      <span className="text-sm font-bold shrink-0" style={{ color: NAVY }}>
                        {selected.carrierPrice.toFixed(0)} €
                      </span>
                    )}
                  </div>
                );
              })()}

              {/* Assignment helper — ONLY when no carrier is assigned yet.
                  These are CITIES/zones with carrier companies (eb_compagnie),
                  not the nominative assigned carrier (eb_user) — so we only show
                  them as a decision aid for transports still to be assigned. */}
              {!selected.carrierName && (
                <div>
                  <p className="text-[11px] uppercase tracking-wide text-slate-500 mb-1.5">
                    Zones de transporteurs proches de {selected.originCity}
                  </p>
                  {nearestCarriers.length === 0 ? (
                    <p className="text-xs text-slate-500">Aucune donnée transporteur.</p>
                  ) : (
                    <div className="space-y-0.5">
                      {nearestCarriers.map((c, i) => {
                        const isHi = !!highlightedCarrier &&
                          Math.abs(highlightedCarrier.lat - c.latitude) < 1e-6 &&
                          Math.abs(highlightedCarrier.lng - c.longitude) < 1e-6;
                        const color = isHi ? '#16794C' : NAVY;
                        return (
                          <button key={`${c.city}-${i}`}
                            className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-panel-border transition-colors text-left"
                            style={isHi
                              ? { background: 'rgba(22,121,76,0.08)', border: '1px solid rgba(22,121,76,0.25)' }
                              : undefined}
                            onClick={() => highlightCarrier(c)}>
                            <span className="text-[10px] font-mono text-slate-500 w-4 text-right shrink-0">{i + 1}</span>
                            <MapPin size={12} className="shrink-0" style={{ color }} />
                            <span className="text-xs text-slate-300 truncate flex-1">
                              {c.city} <span className="text-slate-500">· {c.carrierCount} transp.</span>
                            </span>
                            <span className="text-[11px] font-mono shrink-0" style={{ color }}>{c.dist.toFixed(0)} km</span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              <button className="btn-ghost w-full justify-center text-xs" onClick={clearAll}>
                <RotateCcw size={11} /> Effacer
              </button>
            </div>
          )}

          {/* Filter */}
          <div className="relative">
            <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input-base pl-7 text-xs" placeholder="Filtrer par ville ou transporteur…"
              value={filter} onChange={(e) => setFilter(e.target.value)} />
          </div>

          {/* Transport list */}
          <div className="panel-section p-2 space-y-0.5 max-h-[360px] overflow-y-auto">
            {filtered.length === 0 && <p className="text-xs text-slate-500 text-center py-3">Aucun transport trouvé.</p>}
            {filtered.map((t) => {
              const isSel = selected?.reference === t.reference;
              const loading = isSel && routeMut.isPending;
              return (
                <button key={t.reference} onClick={() => show(t)}
                  className="w-full flex items-center gap-2 px-2.5 py-2 rounded-lg text-left transition-colors"
                  style={isSel ? { background: 'rgba(0,32,96,0.08)', border: '1px solid rgba(0,32,96,0.25)' } : { border: '1px solid transparent' }}>
                  <div className="flex items-center gap-1.5 flex-1 min-w-0 text-xs">
                    <span className="truncate text-slate-300">{t.originCity}</span>
                    <ArrowRight size={11} className="shrink-0 text-slate-500" />
                    <span className="truncate text-slate-300">{t.destCity}</span>
                  </div>
                  {t.carrierName && <Truck size={11} className="shrink-0 text-slate-500" />}
                  {loading ? <Spinner size={12} /> : <Navigation size={12} className="shrink-0" style={{ color: isSel ? NAVY : '#94A3B8' }} />}
                </button>
              );
            })}
          </div>

          {routeMut.error && (
            <div className="panel-section border-accent-red/30">
              <p className="text-xs text-accent-red">{(routeMut.error as Error).message}</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
