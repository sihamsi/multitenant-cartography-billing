import { useEffect } from 'react';
import { CartoMap } from './components/map/CartoMap';
import { Sidebar } from './components/layout/Sidebar';
import { PanelDrawer } from './components/layout/PanelDrawer';
import { MapOverlayInfo } from './components/map/MapOverlayInfo';
import { useAuthStore } from './store/useAuthStore';
import { useMapStore } from './store/useMapStore';
import { LoginPage } from './pages/LoginPage';
import { OAuthCallback } from './pages/OAuthCallback';

const TENANT_ONLY_TABS = new Set(['route', 'transport']);

export function App() {
  const { isAuthenticated, role } = useAuthStore();
  const { activeTab, setActiveTab } = useMapStore();
  const path = window.location.pathname;

  // Close tenant-only panels if admin is logged in
  useEffect(() => {
    if (role === 'admin' && activeTab && TENANT_ONLY_TABS.has(activeTab)) {
      setActiveTab(null);
    }
  }, [role, activeTab, setActiveTab]);

  if (path === '/callback') return <OAuthCallback />;
  if (!isAuthenticated()) return <LoginPage />;

  return (
    <div className="flex w-screen h-screen overflow-hidden" style={{ background: '#F4F6FB' }}>
      {/* Left icon sidebar */}
      <Sidebar />

      {/* Sliding panel drawer */}
      <PanelDrawer />

      {/* Map area */}
      <main className="relative flex-1 h-full overflow-hidden">
        <CartoMap />
        <MapOverlayInfo />
      </main>
    </div>
  );
}
