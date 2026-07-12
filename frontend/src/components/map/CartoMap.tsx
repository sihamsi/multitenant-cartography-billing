import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';
import {
  GoogleMap,
  useLoadScript,
  Marker,
  InfoWindow,
  TrafficLayer,
} from '@react-google-maps/api';
import { useMutation } from '@tanstack/react-query';
import { Crosshair } from 'lucide-react';
import { reverseGeocode } from '../../api/endpoints';
import { useMapStore } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import { CompanyLocationsLayer } from './CompanyLocationsLayer';
import { CarriersLayer } from './CarriersLayer';
import { Spinner } from '../ui/Spinner';

const GOOGLE_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) ?? '';
const LIBRARIES: ('places' | 'geometry')[] = ['places', 'geometry'];

const CONTAINER_STYLE = { width: '100%', height: '100%' };
const DEFAULT_CENTER = { lat: 48.8566, lng: 2.3522 };

function pinSvg(color: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="36" viewBox="0 0 28 36">
    <path d="M14 0C6.268 0 0 6.268 0 14c0 9.333 14 22 14 22S28 23.333 28 14C28 6.268 21.732 0 14 0z" fill="${color}" stroke="white" stroke-width="2"/>
    <circle cx="14" cy="14" r="5" fill="white"/>
  </svg>`;
}

function makePinIcon(color: string, anchor: [number, number] = [14, 36]) {
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(pinSvg(color))}`,
    scaledSize: new window.google.maps.Size(28, 36),
    anchor: new window.google.maps.Point(anchor[0], anchor[1]),
  };
}

const IW_WRAP: React.CSSProperties = { padding: '10px 14px', minWidth: '170px', fontFamily: 'Inter, sans-serif' };
const IW_TITLE: React.CSSProperties = { fontWeight: 700, fontSize: '13px', color: '#0F1B33', marginBottom: '4px' };
const IW_SUB: React.CSSProperties = { fontSize: '11px', color: '#475569', marginBottom: '2px' };
const IW_COORD: React.CSSProperties = { fontSize: '10px', color: '#64748B', marginTop: '6px', fontFamily: 'monospace' };
const IW_DIVIDER: React.CSSProperties = { height: '1px', background: 'rgba(0,32,96,0.12)', margin: '6px 0' };
const IW_OPTIONS: google.maps.InfoWindowOptions = { disableAutoPan: true };

const CLOSE_BTN: React.CSSProperties = {
  position: 'absolute', top: '6px', right: '6px',
  background: 'rgba(0,32,96,0.06)', border: '1px solid rgba(0,32,96,0.18)',
  borderRadius: '50%', width: '18px', height: '18px',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  cursor: 'pointer', color: '#475569', fontSize: '11px', lineHeight: '1',
  padding: 0,
};

export function CartoMap() {
  const { t } = useTranslation();
  const { isLoaded, loadError } = useLoadScript({
    googleMapsApiKey: GOOGLE_API_KEY,
    libraries: LIBRARIES,
    region: 'MA',      // Moroccan border view (Western Sahara integrated, no dashed line)
    language: 'fr',
  });

  const {
    activeMapType, showTrafficLayer, geocodedPoints,
    clickedPoint, routeData, mapCenter, mapZoom,
    openInfoWindowId, setClickedPoint, setOpenInfoWindowId, setMapView,
  } = useMapStore();

  const { tenantId } = useAuthStore();

  const mapRef    = useRef<google.maps.Map | null>(null);
  const polylineRef     = useRef<google.maps.Polyline | null>(null);
  const originMarkerRef = useRef<google.maps.Marker | null>(null);
  const destMarkerRef   = useRef<google.maps.Marker | null>(null);
  const routeIwRef      = useRef<google.maps.InfoWindow | null>(null);

  // ── Imperative InfoWindow for clicked-point (one persistent instance = no tail residue) ──
  const [iwContainer]   = useState(() => document.createElement('div'));
  const clickedIwRef    = useRef<google.maps.InfoWindow | null>(null);
  const [mapInstance, setMapInstance] = useState<google.maps.Map | null>(null);

  // Create the InfoWindow once the map is ready
  useEffect(() => {
    if (!mapInstance) return;

    const iw = new google.maps.InfoWindow({ content: iwContainer, disableAutoPan: true });
    clickedIwRef.current = iw;

    const listener = google.maps.event.addListener(iw, 'closeclick', () => setOpenInfoWindowId(null));

    return () => {
      google.maps.event.removeListener(listener);
      iw.close();
      clickedIwRef.current = null;
    };
  }, [mapInstance, iwContainer, setOpenInfoWindowId]);

  // Open / close / reposition the persistent InfoWindow
  useEffect(() => {
    const iw  = clickedIwRef.current;
    const map = mapInstance;
    if (!iw || !map) return;

    if (openInfoWindowId === 'clicked-point' && clickedPoint) {
      iw.setPosition({ lat: clickedPoint.lat, lng: clickedPoint.lng });
      iw.open(map);
    } else {
      iw.close();
    }
  }, [openInfoWindowId, clickedPoint, mapInstance]);

  // ── Route overlays — imperative ──
  useEffect(() => {
    polylineRef.current?.setMap(null);
    originMarkerRef.current?.setMap(null);
    destMarkerRef.current?.setMap(null);
    polylineRef.current = originMarkerRef.current = destMarkerRef.current = null;

    if (!routeData || !mapRef.current) return;
    const path = routeData.points.map((p) => ({ lat: p.lat, lng: p.lng }));
    if (path.length < 2) return;

    polylineRef.current = new google.maps.Polyline({
      path, strokeColor: '#002060', strokeWeight: 4, strokeOpacity: 0.9, geodesic: true,
      icons: routeData.isStraightLine
        ? [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 1, scale: 3 }, offset: '0', repeat: '16px' }]
        : undefined,
      map: mapRef.current,
    });
    originMarkerRef.current = new google.maps.Marker({
      position: { lat: routeData.origin.lat, lng: routeData.origin.lng },
      icon: makePinIcon('#10b981'), zIndex: 15, map: mapRef.current,
    });
    destMarkerRef.current = new google.maps.Marker({
      position: { lat: routeData.destination.lat, lng: routeData.destination.lng },
      icon: makePinIcon('#ef4444'), zIndex: 15, map: mapRef.current,
    });

    // Clickable popups on the origin (green) and destination (red) markers.
    const iw = new google.maps.InfoWindow();
    routeIwRef.current = iw;
    const durTxt = routeData.durationMin != null
      ? (routeData.durationMin >= 60
          ? `${Math.floor(routeData.durationMin / 60)}h${String(routeData.durationMin % 60).padStart(2, '0')}`
          : `${routeData.durationMin} min`)
      : '';
    const distTxt = routeData.distanceKm != null ? `${routeData.distanceKm.toFixed(0)} km` : '';
    const meta = (distTxt || durTxt)
      ? `<div style="font-size:11px;color:#475569;margin-top:5px">${[distTxt, durTxt].filter(Boolean).join(' · ')}</div>`
      : '';
    const popup = (title: string, color: string, p: { lat: number; lng: number }) =>
      `<div style="font-family:Inter,sans-serif;padding:8px 12px 4px;min-width:150px">
        <div style="font-weight:700;font-size:13px;color:${color}">${title}</div>
        <div style="font-size:11px;color:#64748B;font-family:monospace;margin-top:3px">${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}</div>
        ${meta}
      </div>`;

    originMarkerRef.current.addListener('click', () => {
      iw.setContent(popup('Départ', '#16794C', routeData.origin));
      iw.open({ map: mapRef.current!, anchor: originMarkerRef.current! });
    });
    destMarkerRef.current.addListener('click', () => {
      iw.setContent(popup('Arrivée', '#C0432B', routeData.destination));
      iw.open({ map: mapRef.current!, anchor: destMarkerRef.current! });
    });

    return () => {
      iw.close();
      if (originMarkerRef.current) google.maps.event.clearInstanceListeners(originMarkerRef.current);
      if (destMarkerRef.current) google.maps.event.clearInstanceListeners(destMarkerRef.current);
      polylineRef.current?.setMap(null);
      originMarkerRef.current?.setMap(null);
      destMarkerRef.current?.setMap(null);
      polylineRef.current = originMarkerRef.current = destMarkerRef.current = null;
      routeIwRef.current = null;
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [routeData]);

  // Sync map view with store
  useEffect(() => {
    if (mapRef.current) {
      mapRef.current.panTo({ lat: mapCenter.lat, lng: mapCenter.lng });
      mapRef.current.setZoom(mapZoom);
    }
  }, [mapCenter, mapZoom]);

  const onLoad = useCallback((map: google.maps.Map) => {
    mapRef.current = map;
    setMapInstance(map);
  }, []);

  const { mutate: doReverseGeocode } = useMutation({
    mutationFn: reverseGeocode,
    onSuccess: (data, vars) => {
      setClickedPoint({
        lat: vars.latitude, lng: vars.longitude,
        countryCode: data.countryCode, city: data.city,
        zipCode: data.zipCode, addressLine: data.addressLine,
      });
      setOpenInfoWindowId('clicked-point');
    },
    onError: (_e, vars) => {
      setClickedPoint({ lat: vars.latitude, lng: vars.longitude });
      setOpenInfoWindowId('clicked-point');
    },
  });

  const onMapClick = useCallback(
    (e: google.maps.MapMouseEvent) => {
      if (!tenantId || !e.latLng) return;
      // Only close non-clicked-point popups; clicked-point will just reposition
      if (openInfoWindowId !== 'clicked-point') setOpenInfoWindowId(null);
      doReverseGeocode({ latitude: e.latLng.lat(), longitude: e.latLng.lng() });
    },
    [tenantId, openInfoWindowId, doReverseGeocode, setOpenInfoWindowId],
  );

  // Reset the map back to the default view (and clear the clicked pin).
  const recenter = useCallback(() => {
    setClickedPoint(null);
    setOpenInfoWindowId(null);
    setMapView({ lat: DEFAULT_CENTER.lat, lng: DEFAULT_CENTER.lng }, 5);
  }, [setClickedPoint, setOpenInfoWindowId, setMapView]);

  if (loadError) return (
    <div className="w-full h-full flex items-center justify-center" style={{ background: '#080f24' }}>
      <p className="text-sm text-accent-red">{t('map.loadError')}</p>
    </div>
  );

  if (!isLoaded) return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-3" style={{ background: '#080f24' }}>
      <Spinner size={28} />
      <p className="text-xs text-slate-500">{t('map.loading')}</p>
    </div>
  );

  return (
    <>
      <GoogleMap
        mapContainerStyle={CONTAINER_STYLE}
        center={DEFAULT_CENTER}
        zoom={5}
        mapTypeId={activeMapType}
        options={{
          disableDefaultUI: false, zoomControl: true,
          mapTypeControl: true, mapTypeControlOptions: { style: 2, position: 3 },
          streetViewControl: true, fullscreenControl: true,
          scaleControl: true, rotateControl: true,
          gestureHandling: 'greedy', clickableIcons: false,
        }}
        onLoad={onLoad}
        onClick={onMapClick}
      >
        {showTrafficLayer && <TrafficLayer />}

        <CompanyLocationsLayer />
        <CarriersLayer />

        {/* Geocoded pins */}
        {geocodedPoints.map((point, i) => {
          const id = `geo-${i}-${point.lat}-${point.lng}`;
          return (
            <Marker key={id} position={{ lat: point.lat, lng: point.lng }}
              icon={makePinIcon('#14b8a6')}
              onClick={(e) => { e.stop(); setOpenInfoWindowId(openInfoWindowId === id ? null : id); }}
              zIndex={10} />
          );
        })}
        {geocodedPoints.map((point, i) => {
          const id = `geo-${i}-${point.lat}-${point.lng}`;
          if (openInfoWindowId !== id) return null;
          return (
            <InfoWindow key={`iw-${id}`} position={{ lat: point.lat, lng: point.lng }}
              options={IW_OPTIONS} onCloseClick={() => setOpenInfoWindowId(null)}
              onUnmount={(iw) => iw.close()}>
              <div style={{ ...IW_WRAP, position: 'relative', paddingRight: '28px' }}>
                <button style={CLOSE_BTN} onClick={() => setOpenInfoWindowId(null)} title="Fermer">✕</button>
                <p style={{ ...IW_TITLE, color: '#14b8a6' }}>📍 {t('map.geocodeResult')}</p>
                <div style={IW_DIVIDER} />
                <p style={IW_SUB}>{point.label}</p>
                <p style={IW_COORD}>{point.lat.toFixed(5)}, {point.lng.toFixed(5)}</p>
              </div>
            </InfoWindow>
          );
        })}

        {/* Clicked-point marker (the InfoWindow is imperative, see portal below) */}
        {clickedPoint && (
          <Marker position={{ lat: clickedPoint.lat, lng: clickedPoint.lng }}
            icon={makePinIcon('#f59e0b')}
            onClick={(e) => {
              e.stop();
              setOpenInfoWindowId(openInfoWindowId === 'clicked-point' ? null : 'clicked-point');
            }}
            zIndex={20} />
        )}
      </GoogleMap>

      {/* Floating "recenter" button — always lets the user return to the default view */}
      <button
        onClick={recenter}
        title="Recentrer la carte"
        style={{
          position: 'absolute', bottom: '24px', left: '16px', zIndex: 1000,
          display: 'flex', alignItems: 'center', gap: '6px',
          background: '#FFFFFF', border: '1px solid rgba(0,32,96,0.18)',
          borderRadius: '8px', padding: '7px 11px', cursor: 'pointer',
          boxShadow: '0 2px 8px -2px rgba(15,27,51,0.25)',
          color: '#002060', fontSize: '12px', fontWeight: 600,
          fontFamily: 'Inter, sans-serif',
        }}
      >
        <Crosshair size={14} /> Recentrer
      </button>

      {/* Clicked-point InfoWindow content rendered into the persistent imperative instance */}
      {clickedPoint && createPortal(
        <div style={{ ...IW_WRAP, position: 'relative', paddingRight: '28px' }}>
          <button style={CLOSE_BTN} onClick={() => setOpenInfoWindowId(null)} title="Fermer">✕</button>
          <p style={{ ...IW_TITLE, color: '#f59e0b' }}>📍 {t('map.clickedPoint')}</p>
          <div style={IW_DIVIDER} />
          {clickedPoint.addressLine && <p style={{ ...IW_SUB, color: '#334155' }}>{clickedPoint.addressLine}</p>}
          {clickedPoint.city && (
            <p style={IW_SUB}>
              {clickedPoint.city}
              {clickedPoint.zipCode ? ` ${clickedPoint.zipCode}` : ''}
              {clickedPoint.countryCode ? ` · ${clickedPoint.countryCode.toUpperCase()}` : ''}
            </p>
          )}
          <p style={IW_COORD}>{clickedPoint.lat.toFixed(5)}, {clickedPoint.lng.toFixed(5)}</p>
        </div>,
        iwContainer,
      )}
    </>
  );
}
