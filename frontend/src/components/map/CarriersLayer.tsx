import { MarkerF, InfoWindowF } from '@react-google-maps/api';
import { useQuery } from '@tanstack/react-query';
import { getCarrierLocations } from '../../api/endpoints';
import { useMapStore } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import type { CarrierLocation } from '../../api/types';

const IW_OPTIONS: google.maps.InfoWindowOptions = { disableAutoPan: true };

const NAVY = '#002060';
const HIGHLIGHT_GREEN = '#16794C';

/** A badge with a white truck — clearly a carrier/transport marker. Uniform size.
 *  Renders bigger and in red when highlighted (a "nearest carrier" was clicked). */
function truckIcon(color = NAVY, highlighted = false): google.maps.Icon {
  const size = highlighted ? 42 : 34;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36">
    <circle cx="18" cy="18" r="15.5" fill="${color}" stroke="#ffffff" stroke-width="2"/>
    <rect x="7.5" y="12.5" width="11" height="9.5" rx="1.3" fill="#ffffff"/>
    <path d="M18.5 14.5 H23 L27 18.5 V22 H18.5 Z" fill="#ffffff"/>
    <circle cx="12.5" cy="23" r="2.6" fill="#ffffff"/><circle cx="12.5" cy="23" r="1.1" fill="${color}"/>
    <circle cx="23.5" cy="23" r="2.6" fill="#ffffff"/><circle cx="23.5" cy="23" r="1.1" fill="${color}"/>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new window.google.maps.Size(size, size),
    anchor: new window.google.maps.Point(size / 2, size / 2),
  };
}

function isSamePoint(a: { lat: number; lng: number }, b: { lat: number; lng: number }): boolean {
  return Math.abs(a.lat - b.lat) < 1e-6 && Math.abs(a.lng - b.lng) < 1e-6;
}

export function CarriersLayer() {
  const { showCarrierLocations, openInfoWindowId, setOpenInfoWindowId, highlightedCarrier } = useMapStore();
  const { tenantId } = useAuthStore();

  const { data: locations } = useQuery({
    queryKey: ['carrier-locations', tenantId],
    queryFn: getCarrierLocations,
    enabled: showCarrierLocations,
    staleTime: 10 * 60_000,
  });

  if (!showCarrierLocations || !locations?.length) return null;

  return (
    <>
      {/* Carrier markers — uniform truck icon */}
      {locations.map((loc: CarrierLocation, i: number) => {
        const id = `carrier-${loc.city}-${loc.countryCode}-${i}`;
        const highlighted = !!highlightedCarrier &&
          isSamePoint(highlightedCarrier, { lat: loc.latitude, lng: loc.longitude });
        return (
          <MarkerF
            key={id}
            position={{ lat: loc.latitude, lng: loc.longitude }}
            icon={truckIcon(highlighted ? HIGHLIGHT_GREEN : NAVY, highlighted)}
            onClick={(e) => {
              e.stop();
              setOpenInfoWindowId(openInfoWindowId === id ? null : id);
            }}
            zIndex={highlighted ? 20 : 6}
          />
        );
      })}

      {/* InfoWindows as siblings with position prop — no anchor invariant */}
      {locations.map((loc: CarrierLocation, i: number) => {
        const id = `carrier-${loc.city}-${loc.countryCode}-${i}`;
        if (openInfoWindowId !== id) return null;
        return (
          <InfoWindowF
            key={`iw-${id}`}
            position={{ lat: loc.latitude, lng: loc.longitude }}
            options={IW_OPTIONS}
            onCloseClick={() => setOpenInfoWindowId(null)}
          >
            <div style={{ padding: '10px 14px', minWidth: '170px', fontFamily: 'Inter, sans-serif', position: 'relative', paddingRight: '28px' }}>
              <button
                onClick={() => setOpenInfoWindowId(null)}
                style={{
                  position: 'absolute', top: '6px', right: '6px',
                  background: 'rgba(0,32,96,0.06)', border: '1px solid rgba(0,32,96,0.18)',
                  borderRadius: '50%', width: '18px', height: '18px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  cursor: 'pointer', color: '#475569', fontSize: '11px', lineHeight: 1,
                  padding: 0,
                }}
                title="Fermer"
              >✕</button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px' }}>
                <span style={{
                  width: '10px', height: '10px', background: NAVY, flexShrink: 0, display: 'inline-block',
                  borderRadius: '3px',
                }} />
                <p style={{ fontWeight: 700, fontSize: '13px', color: '#0F1B33', margin: 0 }}>
                  {loc.city ?? '—'}
                </p>
              </div>
              <p style={{ fontSize: '11px', color: '#64748B', margin: '0 0 6px 0' }}>
                {loc.countryCode?.toUpperCase() ?? ''} · Transporteur
              </p>
              <div style={{ height: '1px', background: 'rgba(0,32,96,0.12)', margin: '6px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', alignItems: 'center' }}>
                <span style={{ color: '#475569' }}>Transporteurs</span>
                <span style={{ fontWeight: 700, color: '#002060', fontFamily: 'monospace', fontSize: '13px' }}>
                  {loc.carrierCount.toLocaleString()}
                </span>
              </div>
              <p style={{ fontSize: '10px', color: '#475569', marginTop: '6px', fontFamily: 'monospace' }}>
                {loc.latitude.toFixed(4)}, {loc.longitude.toFixed(4)}
              </p>
            </div>
          </InfoWindowF>
        );
      })}
    </>
  );
}
