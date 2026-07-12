import { UserCircle2, Navigation, Layers, Truck, BarChart3, Waypoints } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useMapStore, SidebarTab } from '../../store/useMapStore';
import { useAuthStore } from '../../store/useAuthStore';
import { cn } from '../../lib/cn';

interface NavItem {
  id: SidebarTab;
  icon: React.ReactNode;
  labelKey: string;
  label?: string;
  requiresAuth?: boolean;
  tenantOnly?: boolean;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'token',    icon: <UserCircle2 size={18} />, labelKey: 'sidebar.profile' },
  { id: 'layers',   icon: <Layers size={18} />,       labelKey: 'sidebar.layers' },
  { id: 'carriers', icon: <Truck size={18} />,        labelKey: 'sidebar.carriers' },
  { id: 'transport', icon: <Waypoints size={18} />,   labelKey: 'sidebar.transport', label: 'Transport', requiresAuth: true, tenantOnly: true },
  { id: 'route',    icon: <Navigation size={18} />,  labelKey: 'sidebar.route',    requiresAuth: true, tenantOnly: true },
  { id: 'billing',  icon: <BarChart3 size={18} />,    labelKey: 'sidebar.billing', requiresAuth: true },
];

export function Sidebar() {
  const { t } = useTranslation();
  const { activeTab, setActiveTab } = useMapStore();
  const { isAuthenticated, role } = useAuthStore();
  const token = isAuthenticated();
  const isAdmin = role === 'admin';

  return (
    <aside className="sidebar-navy flex flex-col items-center w-[68px] h-full py-3.5 shrink-0 z-10"
      style={{ borderRight: '1px solid rgba(255,255,255,0.07)', boxShadow: 'inset -1px 0 0 rgba(0,0,0,0.15)' }}>
      {/* Logo */}
      <div
        className="w-11 h-11 rounded-2xl flex items-center justify-center shrink-0"
        style={{
          background: 'rgba(255,255,255,0.12)',
          border: '1px solid rgba(255,255,255,0.18)',
          boxShadow: '0 4px 12px -4px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.25)',
        }}
        title="GeoTenant"
      >
        <span className="text-xl">🗺️</span>
      </div>

      {/* Divider under logo */}
      <div className="w-7 h-px my-3.5 shrink-0" style={{ background: 'rgba(255,255,255,0.12)' }} />

      {/* Nav items */}
      <nav className="flex flex-col gap-1.5 flex-1">
        {NAV_ITEMS.filter((item) => !(item.tenantOnly && isAdmin)).map((item) => {
          const isActive = activeTab === item.id;
          const isDisabled = item.requiresAuth && !token;

          return (
            <button
              key={item.id}
              className={cn(
                'nav-tab',
                isActive && 'active',
                isDisabled && 'opacity-25 cursor-not-allowed hover:!bg-transparent hover:!translate-y-0',
              )}
              onClick={() => !isDisabled && setActiveTab(item.id)}
              title={t(item.labelKey)}
            >
              {item.icon}
              <span className={cn('text-[9.5px] leading-none tracking-tight', isActive ? 'font-semibold' : 'font-medium')}>
                {t(item.labelKey, { defaultValue: item.label ?? item.labelKey })}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Auth status indicator */}
      <div
        className="mt-auto flex items-center justify-center w-9 h-9 rounded-xl shrink-0"
        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)' }}
        title={token ? 'Authentifié' : 'Non authentifié'}
      >
        <span className="relative flex w-2.5 h-2.5">
          {token && (
            <span
              className="absolute inline-flex w-full h-full rounded-full opacity-60 marker-pulse"
              style={{ background: '#4ADE80' }}
            />
          )}
          <span
            className="relative inline-flex w-2.5 h-2.5 rounded-full"
            style={{ background: token ? '#4ADE80' : 'rgba(255,255,255,0.30)' }}
          />
        </span>
      </div>
    </aside>
  );
}
