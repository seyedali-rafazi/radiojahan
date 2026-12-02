import { create } from 'zustand';
import {
  addFavoriteToDb,
  clearRecentStationsDb,
  clearStationCacheDb,
  getAllFavorites,
  getCachedStationsCount,
  getRecentStations,
  initDatabase,
  loadAppSettings,
  loadLastSelectedCountry,
  loadRecentCountrySearches,
  recordRecentStation,
  removeFavoriteFromDb,
  removeRecentStationDb,
  saveAppSettings,
  saveLastSelectedCountry,
  saveRecentCountrySearches,
} from '@/services/storage/database';
import { audioEngine } from '@/features/player/services/audioEngine';
import {
  AppSettings,
  DEFAULT_APP_SETTINGS,
  FavoriteStation,
  RadioStation,
  RecentStation,
} from '@/types/radio';

interface AppStoreState {
  hydrated: boolean;
  isOffline: boolean;
  selectedCountryCode: string;
  globeSelectionSeq: number;
  favorites: FavoriteStation[];
  favoriteIds: Record<string, true>;
  recentStations: RecentStation[];
  recentCountrySearches: string[];
  settings: AppSettings;
  cachedStationCount: number;

  hydrate: () => Promise<void>;
  setOffline: (offline: boolean) => void;
  selectCountry: (countryCode: string, flyGlobe?: boolean) => void;
  toggleFavorite: (station: RadioStation) => Promise<boolean>;
  isFavorite: (stationuuid: string) => boolean;
  addRecentStation: (station: RadioStation) => Promise<void>;
  removeRecentStation: (stationuuid: string) => Promise<void>;
  updateSavedStation: (station: RadioStation) => Promise<void>;
  clearRecentHistory: () => Promise<void>;
  addRecentCountrySearch: (countryCode: string) => Promise<void>;
  updateSettings: (partial: Partial<AppSettings>) => Promise<void>;
  refreshCacheStats: () => Promise<void>;
  clearCache: () => Promise<void>;
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  hydrated: false,
  isOffline: false,
  selectedCountryCode: 'DE',
  globeSelectionSeq: 0,
  favorites: [],
  favoriteIds: {},
  recentStations: [],
  recentCountrySearches: [],
  settings: DEFAULT_APP_SETTINGS,
  cachedStationCount: 0,

  hydrate: async () => {
    if (get().hydrated) return;
    try {
      await initDatabase();
      const [favorites, recentStations, settings, selectedCountryCode, recentCountrySearches, cachedStationCount] =
        await Promise.all([
          getAllFavorites(),
          getRecentStations(),
          loadAppSettings(),
          loadLastSelectedCountry(),
          loadRecentCountrySearches(),
          getCachedStationsCount(),
        ]);

      const favoriteIds: Record<string, true> = {};
      for (const fav of favorites) {
        favoriteIds[fav.stationuuid] = true;
      }

      await audioEngine.updateSettings(settings);

      set({
        hydrated: true,
        favorites,
        favoriteIds,
        recentStations,
        settings,
        selectedCountryCode,
        recentCountrySearches,
        cachedStationCount,
      });
    } catch {
      set({ hydrated: true });
    }
  },

  setOffline: (isOffline) => set({ isOffline }),

  selectCountry: (countryCode, flyGlobe = false) => {
    const code = countryCode.toUpperCase();
    set((state) => ({
      selectedCountryCode: code,
      globeSelectionSeq: flyGlobe ? state.globeSelectionSeq + 1 : state.globeSelectionSeq,
    }));
    saveLastSelectedCountry(code).catch(() => {});
  },

  toggleFavorite: async (station) => {
    const { favoriteIds, favorites } = get();
    const exists = Boolean(favoriteIds[station.stationuuid]);

    if (exists) {
      const nextIds = { ...favoriteIds };
      delete nextIds[station.stationuuid];
      set({
        favorites: favorites.filter((f) => f.stationuuid !== station.stationuuid),
        favoriteIds: nextIds,
      });
      await removeFavoriteFromDb(station.stationuuid);
      return false;
    } else {
      const saved = await addFavoriteToDb(station);
      set({
        favorites: [saved, ...favorites.filter((f) => f.stationuuid !== station.stationuuid)],
        favoriteIds: { ...favoriteIds, [station.stationuuid]: true },
      });
      return true;
    }
  },

  isFavorite: (stationuuid) => Boolean(get().favoriteIds[stationuuid]),

  addRecentStation: async (station) => {
    const entry = await recordRecentStation(station);
    set((state) => ({
      recentStations: [
        entry,
        ...state.recentStations.filter((r) => r.stationuuid !== station.stationuuid),
      ].slice(0, 60),
    }));
  },

  removeRecentStation: async (stationuuid) => {
    set((state) => ({
      recentStations: state.recentStations.filter((r) => r.stationuuid !== stationuuid),
    }));
    await removeRecentStationDb(stationuuid);
  },

  updateSavedStation: async (station) => {
    const { favoriteIds, favorites, recentStations } = get();
    if (favoriteIds[station.stationuuid]) {
      const saved = await addFavoriteToDb(station);
      set({
        favorites: favorites.map((f) => (f.stationuuid === station.stationuuid ? saved : f)),
      });
    }
    if (recentStations.some((r) => r.stationuuid === station.stationuuid)) {
      const entry = await recordRecentStation(station);
      set({
        recentStations: recentStations.map((r) =>
          r.stationuuid === station.stationuuid ? entry : r
        ),
      });
    }
  },

  clearRecentHistory: async () => {
    await clearRecentStationsDb();
    set({ recentStations: [] });
  },

  addRecentCountrySearch: async (countryCode) => {
    const code = countryCode.toUpperCase();
    const next = [code, ...get().recentCountrySearches.filter((c) => c !== code)].slice(0, 8);
    set({ recentCountrySearches: next });
    await saveRecentCountrySearches(next);
  },

  updateSettings: async (partial) => {
    const next: AppSettings = { ...get().settings, ...partial };
    set({ settings: next });
    await Promise.all([saveAppSettings(next), audioEngine.updateSettings(next)]);
  },

  refreshCacheStats: async () => {
    try {
      const count = await getCachedStationsCount();
      set({ cachedStationCount: count });
    } catch {
      // ignore
    }
  },

  clearCache: async () => {
    await clearStationCacheDb();
    set({ cachedStationCount: 0 });
  },
}));
