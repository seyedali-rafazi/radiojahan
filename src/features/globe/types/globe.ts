export interface GlobeSelectedCountryPayload {
  code: string;
  nameFa: string;
  nameEn: string;
  lat: number;
  lng: number;
}

export type GlobeToRNMessage =
  | { type: 'GLOBE_READY' }
  | { type: 'COUNTRY_SELECTED'; payload: GlobeSelectedCountryPayload }
  | { type: 'GLOBE_TOUCH_START' }
  | { type: 'GLOBE_TOUCH_END' }
  | { type: 'GLOBE_ERROR'; payload: { message: string } };

export type RNToGlobeMessage =
  | { type: 'RESET_GLOBE' }
  | { type: 'SELECT_COUNTRY'; payload: { code: string; nameFa?: string; lat?: number; lng?: number } }
  | { type: 'FLY_TO_COUNTRY'; payload: { code: string; nameFa?: string; lat: number; lng: number; zoom?: number } }
  | { type: 'ZOOM_IN' }
  | { type: 'ZOOM_OUT' };

export interface EarthGlobeHandle {
  resetGlobe: () => void;
  selectCountry: (code: string, lat?: number, lng?: number, nameFa?: string) => void;
  flyToCountry: (code: string, lat: number, lng: number, nameFa?: string, zoom?: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
}
