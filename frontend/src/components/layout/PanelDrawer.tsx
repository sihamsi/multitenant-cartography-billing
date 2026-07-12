import { X } from 'lucide-react';
import { useMapStore } from '../../store/useMapStore';
import { TokenPanel } from '../panels/TokenPanel';
import { RoutePlannerPanel } from '../panels/RoutePlannerPanel';
import { LayersPanel } from '../panels/LayersPanel';
import { CarriersPanel } from '../panels/CarriersPanel';
import { BillingPanel } from '../panels/BillingPanel';
import { TransportDemoPanel } from '../panels/TransportDemoPanel';

const PANEL_TITLES: Record<string, string> = {
  token:    'Profil',
  route:    'Planificateur de route',
  transport: 'Transports',
  carriers: 'Transporteurs',
  layers:   'Couches cartographiques',
  billing:  'Usage & Facturation',
};

export function PanelDrawer() {
  const { activeTab, setActiveTab } = useMapStore();

  if (!activeTab) return null;

  return (
    <div className="relative w-80 h-full flex flex-col shrink-0 z-10 animate-slide-in"
      style={{ background: '#FFFFFF', borderRight: '1px solid rgba(0,32,96,0.10)', boxShadow: '8px 0 40px -16px rgba(15,27,51,0.18)' }}>
      {/* Panel header */}
      <div className="flex items-center justify-between px-5 pt-5 pb-4 shrink-0"
        style={{ borderBottom: '1px solid rgba(0,32,96,0.08)' }}>
        <h1 className="font-display text-[19px] leading-tight tracking-tightest" style={{ color: '#002060' }}>
          {PANEL_TITLES[activeTab] ?? activeTab}
        </h1>
        <button
          className="text-ink-500 hover:text-ink-50 transition-colors p-1.5 rounded-lg hover:bg-panel-raised"
          onClick={() => setActiveTab(null)}
        >
          <X size={16} />
        </button>
      </div>

      {/* Panel content */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === 'token'    && <TokenPanel />}
        {activeTab === 'route'    && <RoutePlannerPanel />}
        {activeTab === 'transport' && <TransportDemoPanel />}
        {activeTab === 'carriers' && <CarriersPanel />}
        {activeTab === 'layers'   && <LayersPanel />}
        {activeTab === 'billing'  && <BillingPanel />}
      </div>
    </div>
  );
}
