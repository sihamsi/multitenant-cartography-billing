import { MarkerF, InfoWindowF } from '@react-google-maps/api';
import { useQuery } from '@tanstack/react-query';
import { getPartyLocations } from '../../api/endpoints';
import { useMapStore } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import type { PartyLocation } from '../../api/types';

const IW_OPTIONS: google.maps.InfoWindowOptions = { disableAutoPan: true };

const CLIENT_YELLOW = '#E0A020';

/** A yellow badge with a white building — clearly a client/company marker. Uniform size. */
function buildingIcon(): google.maps.Icon {
  const size = 32;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 36 36">
    <circle cx="18" cy="18" r="15.5" fill="${CLIENT_YELLOW}" stroke="#ffffff" stroke-width="2"/>
    <rect x="11" y="10" width="14" height="16" rx="1" fill="#ffffff"/>
    <rect x="13.5" y="12.5" width="3" height="3" fill="${CLIENT_YELLOW}"/>
    <rect x="19.5" y="12.5" width="3" height="3" fill="${CLIENT_YELLOW}"/>
    <rect x="13.5" y="17" width="3" height="3" fill="${CLIENT_YELLOW}"/>
    <rect x="19.5" y="17" width="3" height="3" fill="${CLIENT_YELLOW}"/>
    <rect x="16.5" y="21.5" width="3" height="4.5" fill="${CLIENT_YELLOW}"/>
  </svg>`;
  return {
    url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`,
    scaledSize: new window.google.maps.Size(size, size),
    anchor: new window.google.maps.Point(size / 2, size / 2),
  };
}

export function CompanyLocationsLayer() {
  const { showCompanyLocations, openInfoWindowId, setOpenInfoWindowId } = useMapStore();
  const { tenantId } = useAuthStore();

  const { data: locations } = useQuery({
    queryKey: ['party-locations', tenantId],
    queryFn: getPartyLocations,
    enabled: !!tenantId && showCompanyLocations,
    staleTime: 5 * 60_000,
  });

  if (!showCompanyLocations || !locations?.length) return null;

  return (
    <>
      {/* Client markers — uniform yellow building icon */}
      {locations.map((loc: PartyLocation, i: number) => {
        const id = `company-${loc.city}-${loc.countryCode}-${i}`;
        return (
          <MarkerF
            key={id}
            position={{ lat: loc.latitude, lng: loc.longitude }}
            icon={buildingIcon()}
            onClick={(e) => {
              e.stop();
              setOpenInfoWindowId(openInfoWindowId === id ? null : id);
            }}
            zIndex={5}
          />
        );
      })}

      {/* InfoWindows as siblings with position prop — no anchor invariant */}
      {locations.map((loc: PartyLocation, i: number) => {
        const id = `company-${loc.city}-${loc.countryCode}-${i}`;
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
                <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: CLIENT_YELLOW, flexShrink: 0, display: 'inline-block' }} />
                <p style={{ fontWeight: 700, fontSize: '13px', color: '#0F1B33', margin: 0 }}>
                  {loc.city ?? '—'}
                </p>
              </div>
              <p style={{ fontSize: '11px', color: '#64748B', margin: '0 0 6px 0' }}>
                {loc.countryCode?.toUpperCase() ?? ''} · Client
              </p>
              <div style={{ height: '1px', background: 'rgba(0,32,96,0.12)', margin: '6px 0' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', alignItems: 'center' }}>
                <span style={{ color: '#475569' }}>Parties</span>
                <span style={{ fontWeight: 700, color: '#002060', fontFamily: 'monospace', fontSize: '13px' }}>
                  {loc.partyCount.toLocaleString()}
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
