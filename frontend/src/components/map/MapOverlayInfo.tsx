import { useMapStore } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { getPartyLocations } from '../../api/endpoints';
import { MousePointerClick, Route, MapPin, Building2 } from 'lucide-react';

export function MapOverlayInfo() {
  const { t } = useTranslation();
  const { geocodedPoints, routeData, clickedPoint, showCompanyLocations } = useMapStore();
  const { tenantId } = useAuthStore();
  const token = tenantId;

  const { data: locations } = useQuery({
    queryKey: ['party-locations', tenantId],
    queryFn: getPartyLocations,
    enabled: !!tenantId && showCompanyLocations,
    staleTime: 5 * 60_000,
  });

  return (
    <>
      {/* Top-left: status pills (right side occupied by Google Maps controls) */}
      <div className="absolute top-4 left-4 z-[1000] flex flex-col gap-2 items-start">
        {tenantId && (
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium text-ink-200 shadow-panel backdrop-blur-sm"
            style={{ background: 'rgba(255,255,255,0.95)', border: '1px solid rgba(0,32,96,0.12)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-accent-teal" />
            {tenantId}
          </div>
        )}
        {showCompanyLocations && locations && locations.length > 0 && (
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-panel backdrop-blur-sm"
            style={{ background: 'rgba(255,255,255,0.95)', border: '1px solid rgba(0,32,96,0.20)', color: '#002060' }}
          >
            <Building2 size={11} />
            {locations.length} {t('overlay.cities')} · {locations.reduce((s, l) => s + l.partyCount, 0).toLocaleString()} {t('overlay.parties')}
          </div>
        )}
        {routeData && (
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-panel backdrop-blur-sm"
            style={{ background: 'rgba(255,255,255,0.95)', border: '1px solid rgba(109,91,158,0.30)', color: '#6D5B9E' }}
          >
            <Route size={11} />
            {routeData.points.length} points
            {routeData.isStraightLine && ` · ${t('overlay.estimated')}`}
          </div>
        )}
        {geocodedPoints.length > 0 && (
          <div
            className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium shadow-panel backdrop-blur-sm"
            style={{ background: 'rgba(255,255,255,0.95)', border: '1px solid rgba(14,124,134,0.30)', color: '#0E7C86' }}
          >
            <MapPin size={11} />
            {geocodedPoints.length} {geocodedPoints.length > 1 ? t('overlay.pins') : t('overlay.pin')}
          </div>
        )}
      </div>

      {/* Bottom center: hint */}
      {token && !clickedPoint && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[1000] pointer-events-none">
          <div
            className="flex items-center gap-2 rounded-full px-4 py-2 text-xs text-ink-300 shadow-panel backdrop-blur-sm"
            style={{ background: 'rgba(255,255,255,0.92)', border: '1px solid rgba(0,32,96,0.12)' }}
          >
            <MousePointerClick size={12} />
            {t('map.clickHint')}
          </div>
        </div>
      )}
    </>
  );
}
