import { useState, useMemo } from 'react';
import { MapPin, ArrowRight, RotateCcw, Route, AlertTriangle, Truck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMutation, useQuery } from '@tanstack/react-query';
import { geocodeAddress, getRoutePolyline, getCarrierLocations } from '../../api/endpoints';
import { useMapStore } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import { Spinner } from '../ui/Spinner';

function haversineKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371;
  const dLat = ((bLat - aLat) * Math.PI) / 180;
  const dLng = ((bLng - aLng) * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function RoutePlannerPanel() {
  const { t } = useTranslation();
  const { tenantId: token } = useAuthStore();
  const {
    setRouteData, routeData, clickedPoint, setMapView,
    setShowCarrierLocations, highlightedCarrier, setHighlightedCarrier,
  } = useMapStore();

  const [originCity, setOriginCity] = useState('');
  const [originCountry, setOriginCountry] = useState('FR');
  const [destCity, setDestCity] = useState('');
  const [destCountry, setDestCountry] = useState('FR');

  const [originLatLng, setOriginLatLng] = useState<{ lat: number; lng: number } | null>(null);
  const [destLatLng, setDestLatLng]     = useState<{ lat: number; lng: number } | null>(null);

  const geocodeOrigin = useMutation({
    mutationFn: () => geocodeAddress({ city: originCity, countryCode: originCountry }),
    onSuccess: (data) => {
      if (data.found && data.latitude != null && data.longitude != null)
        setOriginLatLng({ lat: data.latitude, lng: data.longitude });
    },
  });

  const geocodeDest = useMutation({
    mutationFn: () => geocodeAddress({ city: destCity, countryCode: destCountry }),
    onSuccess: (data) => {
      if (data.found && data.latitude != null && data.longitude != null)
        setDestLatLng({ lat: data.latitude, lng: data.longitude });
    },
  });

  const routeMutation = useMutation({
    mutationFn: () =>
      getRoutePolyline({
        originLatitude: originLatLng!.lat,
        originLongitude: originLatLng!.lng,
        destinationLatitude: destLatLng!.lat,
        destinationLongitude: destLatLng!.lng,
      }),
    onSuccess: (data) => {
      if (data.found && data.points.length >= 2) {
        setRouteData({
          origin: originLatLng!,
          destination: destLatLng!,
          points: data.points.map((p) => ({ lat: p.latitude, lng: p.longitude })),
          isStraightLine: data.fallbackStraightLine,
          distanceKm: data.distanceMeters != null ? data.distanceMeters / 1000 : undefined,
          durationMin: data.durationSeconds != null ? Math.round(data.durationSeconds / 60) : undefined,
        });
      }
    },
  });

  // Carrier hubs — for the "nearest carriers to the route origin" helper.
  const { data: carriers } = useQuery({
    queryKey: ['carrier-locations', token],
    queryFn: getCarrierLocations,
    enabled: !!token,
    staleTime: 10 * 60_000,
  });

  const nearestCarriers = useMemo(() => {
    if (!routeData || !originLatLng || !carriers) return [];
    return carriers
      .map((c) => ({ ...c, dist: haversineKm(originLatLng.lat, originLatLng.lng, c.latitude, c.longitude) }))
      .sort((a, b) => a.dist - b.dist)
      .slice(0, 5);
  }, [routeData, originLatLng, carriers]);

  function useClickedAsOrigin() {
    if (!clickedPoint) return;
    setOriginLatLng({ lat: clickedPoint.lat, lng: clickedPoint.lng });
    if (clickedPoint.city) setOriginCity(clickedPoint.city);
    if (clickedPoint.countryCode) setOriginCountry(clickedPoint.countryCode);
  }

  function useClickedAsDest() {
    if (!clickedPoint) return;
    setDestLatLng({ lat: clickedPoint.lat, lng: clickedPoint.lng });
    if (clickedPoint.city) setDestCity(clickedPoint.city);
    if (clickedPoint.countryCode) setDestCountry(clickedPoint.countryCode);
  }

  function highlightCarrier(c: { latitude: number; longitude: number }) {
    setShowCarrierLocations(true);
    setHighlightedCarrier({ lat: c.latitude, lng: c.longitude });
    setMapView({ lat: c.latitude, lng: c.longitude }, 9);
  }

  function clearRoute() {
    setRouteData(null);
    setOriginLatLng(null);
    setDestLatLng(null);
    setOriginCity('');
    setDestCity('');
    setHighlightedCarrier(null);
  }

  const canRoute = originLatLng && destLatLng;

  return (
    <div className="flex flex-col gap-4 animate-fade-in">
      {!token && (
        <div className="flex items-center gap-2 bg-accent-amber/10 border border-accent-amber/20 rounded-lg p-3">
          <p className="text-xs text-accent-amber">{t('route.notAuthenticated')}</p>
        </div>
      )}

      {/* Clicked point quick-set */}
      {clickedPoint && (
        <div className="panel-section border-accent-teal/30 space-y-2">
          <p className="text-xs font-medium text-accent-teal">📍 {t('route.clickedLocation')}</p>
          <p className="text-xs text-slate-500 font-mono">
            {clickedPoint.lat.toFixed(5)}, {clickedPoint.lng.toFixed(5)}
            {clickedPoint.city && ` — ${clickedPoint.city}`}
          </p>
          <div className="flex gap-2">
            <button className="btn-secondary flex-1 text-xs py-1.5" onClick={useClickedAsOrigin}>
              {t('route.setAsOrigin')}
            </button>
            <button className="btn-secondary flex-1 text-xs py-1.5" onClick={useClickedAsDest}>
              {t('route.setAsDest')}
            </button>
          </div>
        </div>
      )}

      {/* Origin */}
      <div className="panel-section space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-accent-green border-2 border-accent-green/50" />
          <span className="text-xs font-semibold text-slate-300">{t('route.origin')}</span>
          {originLatLng && <span className="badge-success ml-auto text-xs">{t('route.geocoded')}</span>}
        </div>
        <div className="flex gap-2">
          <input className="input-base flex-1" placeholder={t('route.city')} value={originCity}
            onChange={(e) => setOriginCity(e.target.value)} />
          <input className="input-base w-16 text-center" placeholder="FR" maxLength={2}
            value={originCountry} onChange={(e) => setOriginCountry(e.target.value.toUpperCase())} />
        </div>
        {originLatLng && (
          <p className="text-xs font-mono text-slate-500">
            {originLatLng.lat.toFixed(5)}, {originLatLng.lng.toFixed(5)}
          </p>
        )}
        <button className="btn-secondary w-full text-xs py-1.5"
          onClick={() => geocodeOrigin.mutate()} disabled={!token || !originCity || geocodeOrigin.isPending}>
          {geocodeOrigin.isPending ? <Spinner size={12} /> : <MapPin size={12} />}
          {t('route.geocodeOrigin')}
        </button>
      </div>

      {/* Arrow */}
      <div className="flex items-center justify-center">
        <ArrowRight size={16} className="text-slate-600" />
      </div>

      {/* Destination */}
      <div className="panel-section space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-accent-red border-2 border-accent-red/50" />
          <span className="text-xs font-semibold text-slate-300">{t('route.destination')}</span>
          {destLatLng && <span className="badge-success ml-auto text-xs">{t('route.geocoded')}</span>}
        </div>
        <div className="flex gap-2">
          <input className="input-base flex-1" placeholder={t('route.city')} value={destCity}
            onChange={(e) => setDestCity(e.target.value)} />
          <input className="input-base w-16 text-center" placeholder="FR" maxLength={2}
            value={destCountry} onChange={(e) => setDestCountry(e.target.value.toUpperCase())} />
        </div>
        {destLatLng && (
          <p className="text-xs font-mono text-slate-500">
            {destLatLng.lat.toFixed(5)}, {destLatLng.lng.toFixed(5)}
          </p>
        )}
        <button className="btn-secondary w-full text-xs py-1.5"
          onClick={() => geocodeDest.mutate()} disabled={!token || !destCity || geocodeDest.isPending}>
          {geocodeDest.isPending ? <Spinner size={12} /> : <MapPin size={12} />}
          {t('route.geocodeDest')}
        </button>
      </div>

      {/* Calculate */}
      <button className="btn-primary w-full" onClick={() => routeMutation.mutate()}
        disabled={!canRoute || routeMutation.isPending}>
        {routeMutation.isPending ? <Spinner size={14} /> : <Route size={14} />}
        {t('route.calculate')}
      </button>

      {/* Result */}
      {routeData && (
        <div className="panel-section space-y-2 border-accent-purple/30 animate-fade-in">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-accent-purple animate-pulse" />
            <span className="text-xs font-medium text-accent-purple">{t('route.calculated')}</span>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {routeData.distanceKm != null && (
              <div>
                <p className="text-slate-500">Distance</p>
                <p className="text-slate-200 font-mono">{routeData.distanceKm.toFixed(1)} km</p>
              </div>
            )}
            {routeData.durationMin != null && (
              <div>
                <p className="text-slate-500">Durée</p>
                <p className="text-slate-200 font-mono">
                  {routeData.durationMin >= 60
                    ? `${Math.floor(routeData.durationMin / 60)} h ${routeData.durationMin % 60} min`
                    : `${routeData.durationMin} min`}
                </p>
              </div>
            )}
            <div>
              <p className="text-slate-500">{t('route.type')}</p>
              <p className={routeData.isStraightLine ? 'text-accent-amber' : 'text-accent-green'}>
                {routeData.isStraightLine ? t('route.straightLine') : t('route.roadRoute')}
              </p>
            </div>
          </div>
          {routeData.isStraightLine && (
            <div className="flex items-start gap-1.5 bg-accent-amber/10 border border-accent-amber/20 rounded p-2">
              <AlertTriangle size={11} className="text-accent-amber mt-0.5 shrink-0" />
              <p className="text-xs text-accent-amber/80">{t('route.straightLineWarning')}</p>
            </div>
          )}
          <button className="btn-ghost w-full justify-center text-xs" onClick={clearRoute}>
            <RotateCcw size={11} /> {t('route.clearRoute')}
          </button>
        </div>
      )}

      {/* Nearest carriers to the route origin (assignment helper) */}
      {routeData && nearestCarriers.length > 0 && (
        <div className="panel-section space-y-2">
          <p className="text-[11px] uppercase tracking-wide text-slate-500">
            Transporteurs proches du départ
          </p>
          <div className="space-y-0.5">
            {nearestCarriers.map((c, i) => {
              const isHi = !!highlightedCarrier &&
                Math.abs(highlightedCarrier.lat - c.latitude) < 1e-6 &&
                Math.abs(highlightedCarrier.lng - c.longitude) < 1e-6;
              const color = isHi ? '#16794C' : '#002060';
              return (
                <button key={`${c.city}-${i}`}
                  className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-panel-border transition-colors text-left"
                  style={isHi ? { background: 'rgba(22,121,76,0.08)', border: '1px solid rgba(22,121,76,0.25)' } : undefined}
                  onClick={() => highlightCarrier(c)}>
                  <span className="text-[10px] font-mono text-slate-500 w-4 text-right shrink-0">{i + 1}</span>
                  <Truck size={12} className="shrink-0" style={{ color }} />
                  <span className="text-xs text-slate-300 truncate flex-1">
                    {c.city} <span className="text-slate-500">· {c.carrierCount} transp.</span>
                  </span>
                  <span className="text-[11px] font-mono shrink-0" style={{ color }}>{c.dist.toFixed(0)} km</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {routeMutation.error && (
        <div className="panel-section border-accent-red/30">
          <p className="text-xs text-accent-red">
            {(routeMutation.error as Error).message || t('route.routeFailed')}
          </p>
        </div>
      )}

    </div>
  );
}
