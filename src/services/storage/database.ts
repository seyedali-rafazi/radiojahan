import * as SQLite from 'expo-sqlite';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppSettings,
  DEFAULT_APP_SETTINGS,
  FavoriteStation,
  RadioStation,
  RecentStation,
} from '@/types/radio';

const DB_NAME = 'radio_jahan_v1.db';
const SETTINGS_ASYNC_KEY = '@radio_jahan_settings';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync(DB_NAME);
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS favorites (
          stationuuid TEXT PRIMARY KEY NOT NULL,
          data TEXT NOT NULL,
          saved_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS recent_stations (
          stationuuid TEXT PRIMARY KEY NOT NULL,
          data TEXT NOT NULL,
          last_played_at INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS cached_stations (
          stationuuid TEXT PRIMARY KEY NOT NULL,
          countrycode TEXT NOT NULL,
          data TEXT NOT NULL,
          updated_at INTEGER NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_cached_country ON cached_stations(countrycode);
        CREATE TABLE IF NOT EXISTS app_meta (
          key TEXT PRIMARY KEY NOT NULL,
          value TEXT NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

export async function initDatabase(): Promise<void> {
  await getDb();
}

// --- Favorites ---

export async function getAllFavorites(): Promise<FavoriteStation[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ data: string; saved_at: number }>(
    'SELECT data, saved_at FROM favorites ORDER BY saved_at DESC'
  );
  const result: FavoriteStation[] = [];
  for (const row of rows) {
    try {
      const station = JSON.parse(row.data) as RadioStation;
      result.push({ ...station, savedAt: row.saved_at });
    } catch {
      // Skip malformed rows
    }
  }
  return result;
}

export async function addFavoriteToDb(station: RadioStation): Promise<FavoriteStation> {
  const db = await getDb();
  const savedAt = Date.now();
  await db.runAsync(
    'INSERT OR REPLACE INTO favorites (stationuuid, data, saved_at) VALUES (?, ?, ?)',
    station.stationuuid,
    JSON.stringify(station),
    savedAt
  );
  return { ...station, savedAt };
}

export async function removeFavoriteFromDb(stationuuid: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM favorites WHERE stationuuid = ?', stationuuid);
}

// --- Recently Played ---

export async function getRecentStations(limit = 60): Promise<RecentStation[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ data: string; last_played_at: number }>(
    'SELECT data, last_played_at FROM recent_stations ORDER BY last_played_at DESC LIMIT ?',
    limit
  );
  const result: RecentStation[] = [];
  for (const row of rows) {
    try {
      const station = JSON.parse(row.data) as RadioStation;
      result.push({ ...station, lastPlayedAt: row.last_played_at });
    } catch {
      // Skip malformed rows
    }
  }
  return result;
}

export async function recordRecentStation(station: RadioStation): Promise<RecentStation> {
  const db = await getDb();
  const now = Date.now();
  await db.runAsync(
    'INSERT OR REPLACE INTO recent_stations (stationuuid, data, last_played_at) VALUES (?, ?, ?)',
    station.stationuuid,
    JSON.stringify(station),
    now
  );
  // Keep history tidy (max 100 entries)
  await db.runAsync(
    `DELETE FROM recent_stations WHERE stationuuid NOT IN (
      SELECT stationuuid FROM recent_stations ORDER BY last_played_at DESC LIMIT 100
    )`
  );
  return { ...station, lastPlayedAt: now };
}

export async function removeRecentStationDb(stationuuid: string): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recent_stations WHERE stationuuid = ?', stationuuid);
}

export async function clearRecentStationsDb(): Promise<void> {
  const db = await getDb();
  await db.runAsync('DELETE FROM recent_stations');
}

// --- Station Cache (Offline metadata access) ---

export async function cacheStationsForCountry(
  countryCode: string,
  stations: RadioStation[]
): Promise<void> {
  if (stations.length === 0) return;
  const db = await getDb();
  const now = Date.now();
  const code = countryCode.toUpperCase();
  await db.withTransactionAsync(async () => {
    // Replace previous snapshot for this country so removed/dead stations don't accumulate
    await db.runAsync('DELETE FROM cached_stations WHERE countrycode = ?', code);
    for (const st of stations.slice(0, 120)) {
      await db.runAsync(
        'INSERT OR REPLACE INTO cached_stations (stationuuid, countrycode, data, updated_at) VALUES (?, ?, ?, ?)',
        st.stationuuid,
        code,
        JSON.stringify(st),
        now
      );
    }
  });
}

export async function getCachedStationsByCountry(countryCode: string): Promise<RadioStation[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<{ data: string }>(
    'SELECT data FROM cached_stations WHERE countrycode = ?',
    countryCode.toUpperCase()
  );
  const list: RadioStation[] = [];
  for (const row of rows) {
    try {
      list.push(JSON.parse(row.data) as RadioStation);
    } catch {
      // ignore
    }
  }
  return list;
}

export async function cacheCountryCounts(counts: Record<string, number>): Promise<void> {
  await setMetaValue('cached_country_counts', JSON.stringify(counts));
}

export async function getCachedCountryCounts(): Promise<Record<string, number> | null> {
  try {
    const raw = await getMetaValue('cached_country_counts');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, number>) : null;
  } catch {
    return null;
  }
}

export async function cachePopularStations(stations: RadioStation[]): Promise<void> {
  if (stations.length === 0) return;
  await setMetaValue('cached_popular_stations', JSON.stringify(stations.slice(0, 30)));
}

export async function getCachedPopularStations(): Promise<RadioStation[]> {
  try {
    const raw = await getMetaValue('cached_popular_stations');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as RadioStation[]) : [];
  } catch {
    return [];
  }
}

export async function getCachedStationsCount(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM cached_stations'
  );
  return row?.count ?? 0;
}

export async function clearStationCacheDb(): Promise<void> {
  const db = await getDb();
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM cached_stations');
    await db.runAsync(
      "DELETE FROM app_meta WHERE key IN ('cached_country_counts', 'cached_popular_stations')"
    );
  });
}

// --- App Meta & Settings ---

export async function setMetaValue(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(
    'INSERT OR REPLACE INTO app_meta (key, value) VALUES (?, ?)',
    key,
    value
  );
}

export async function getMetaValue(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_meta WHERE key = ?',
    key
  );
  return row?.value ?? null;
}

export async function loadAppSettings(): Promise<AppSettings> {
  try {
    const raw = await getMetaValue('settings');
    if (raw) {
      return { ...DEFAULT_APP_SETTINGS, ...(JSON.parse(raw) as Partial<AppSettings>) };
    }
    const fallback = await AsyncStorage.getItem(SETTINGS_ASYNC_KEY);
    if (fallback) {
      return { ...DEFAULT_APP_SETTINGS, ...(JSON.parse(fallback) as Partial<AppSettings>) };
    }
  } catch {
    // Use defaults
  }
  return DEFAULT_APP_SETTINGS;
}

export async function saveAppSettings(settings: AppSettings): Promise<void> {
  const serialized = JSON.stringify(settings);
  await setMetaValue('settings', serialized);
  try {
    await AsyncStorage.setItem(SETTINGS_ASYNC_KEY, serialized);
  } catch {
    // SQLite is primary
  }
}

export async function loadLastSelectedCountry(): Promise<string> {
  const code = await getMetaValue('last_selected_country');
  return code && code.length === 2 ? code.toUpperCase() : 'DE';
}

export async function saveLastSelectedCountry(code: string): Promise<void> {
  await setMetaValue('last_selected_country', code.toUpperCase());
}

export async function loadRecentCountrySearches(): Promise<string[]> {
  try {
    const raw = await getMetaValue('recent_country_searches');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export async function saveRecentCountrySearches(codes: string[]): Promise<void> {
  await setMetaValue('recent_country_searches', JSON.stringify(codes.slice(0, 10)));
}
