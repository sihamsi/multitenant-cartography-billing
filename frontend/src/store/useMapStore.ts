import { create } from 'zustand';

export type LatLng = { lat: number; lng: number };

export interface GeocodedPoint {
  lat: number;
  lng: number;
  label: string;
}

export interface ClickedPoint {
  lat: number;
  lng: number;
  countryCode?: string | null;
  city?: string | null;
  zipCode?: string | null;
  addressLine?: string | null;
}

export interface RouteData {
  origin: LatLng;
  destination: LatLng;
  points: LatLng[];
  isStraightLine: boolean;
  distanceKm?: number;
  durationMin?: number;
}

export type SidebarTab = 'token' | 'route' | 'transport' | 'carriers' | 'layers' | 'billing';
export type GoogleMapType = 'roadmap' | 'satellite' | 'hybrid' | 'terrain';

export interface MapState {
  activeTab: SidebarTab | null;
  activeMapType: GoogleMapType;
  geocodedPoints: GeocodedPoint[];
  clickedPoint: ClickedPoint | null;
  routeData: RouteData | null;
  mapCenter: LatLng;
  mapZoom: number;
  showCompanyLocations: boolean;
  showCarrierLocations: boolean;
  showTrafficLayer: boolean;
  /** ID of the currently-open InfoWindow — only one can be open at a time */
  openInfoWindowId: string | null;
  /** Carrier hub highlighted (shown in red) after a "nearest carrier" click */
  highlightedCarrier: LatLng | null;

  setActiveTab: (tab: SidebarTab | null) => void;
  setActiveMapType: (type: GoogleMapType) => void;
  addGeocodedPoint: (point: GeocodedPoint) => void;
  clearGeocodedPoints: () => void;
  setClickedPoint: (point: ClickedPoint | null) => void;
  setRouteData: (route: RouteData | null) => void;
  setMapView: (center: LatLng, zoom: number) => void;
  setShowCompanyLocations: (v: boolean) => void;
  setShowCarrierLocations: (v: boolean) => void;
  setShowTrafficLayer: (v: boolean) => void;
  setOpenInfoWindowId: (id: string | null) => void;
  setHighlightedCarrier: (c: LatLng | null) => void;
}

export const useMapStore = create<MapState>()((set) => ({
  activeTab: 'token',
  activeMapType: 'roadmap',
  geocodedPoints: [],
  clickedPoint: null,
  routeData: null,
  mapCenter: { lat: 48.8566, lng: 2.3522 },
  mapZoom: 5,
  showCompanyLocations: false,
  showCarrierLocations: false,
  showTrafficLayer: false,
  openInfoWindowId: null,
  highlightedCarrier: null,

  setActiveTab: (tab) =>
    set((s) => {
      const next = s.activeTab === tab ? null : tab;
      // Clear the drawn route when navigating to a different feature (but keep it
      // when simply closing the drawer, or switching between Route and Transport).
      const keepsRoute = next === null || next === 'route' || next === 'transport';
      return { activeTab: next, ...(keepsRoute ? {} : { routeData: null }) };
    }),
  setActiveMapType: (type) => set({ activeMapType: type }),
  addGeocodedPoint: (point) =>
    set((s) => ({ geocodedPoints: [...s.geocodedPoints.slice(-9), point] })),
  clearGeocodedPoints: () => set({ geocodedPoints: [] }),
  setClickedPoint: (point) => set({ clickedPoint: point }),
  setRouteData: (route) => set({ routeData: route }),
  setMapView: (center, zoom) => set({ mapCenter: center, mapZoom: zoom }),
  setShowCompanyLocations: (v) => set({ showCompanyLocations: v }),
  setShowCarrierLocations: (v) => set({ showCarrierLocations: v }),
  setShowTrafficLayer: (v) => set({ showTrafficLayer: v }),
  setOpenInfoWindowId: (id) => set({ openInfoWindowId: id }),
  setHighlightedCarrier: (c) => set({ highlightedCarrier: c }),
}));
