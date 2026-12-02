import { GENRE_CATEGORIES, GenreCategoryId } from '@/localization/fa';
import {
  cacheCountryCounts,
  cachePopularStations,
  cacheStationsForCountry,
  getCachedCountryCounts,
  getCachedPopularStations,
  getCachedStationsByCountry,
} from '@/services/storage/database';
import { AudioQualityPreference, RadioStation, StationSortOption } from '@/types/radio';

const FALLBACK_SERVERS = [
  'https://de1.api.radio-browser.info',
  'https://de2.api.radio-browser.info',
  'https://fi1.api.radio-browser.info',
  'https://at1.api.radio-browser.info',
];

const USER_AGENT = 'RadioJahan/1.0.0 (Mobile; Persian World Radio)';
const REQUEST_TIMEOUT_MS = 12000;

let discoveredServers: string[] = [];
let activeServerIndex = 0;
let lastDiscoveryAt = 0;
const DISCOVERY_TTL_MS = 15 * 60 * 1000;

async function fetchWithTimeout(
  url: string,
  timeoutMs = REQUEST_TIMEOUT_MS,
  init?: RequestInit
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
      headers: {
        Accept: 'application/json',
        'User-Agent': USER_AGENT,
        ...(init?.headers ?? {}),
      },
    });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Discovers live Radio Browser API mirror servers dynamically via the official servers endpoint.
 */
export async function discoverApiServers(force = false): Promise<string[]> {
  const now = Date.now();
  if (!force && discoveredServers.length > 0 && now - lastDiscoveryAt < DISCOVERY_TTL_MS) {
    return discoveredServers;
  }

  try {
    const res = await fetchWithTimeout('https://all.api.radio-browser.info/json/servers', 7000);
    if (res.ok) {
      const data = (await res.json()) as { name?: string }[];
      const hosts = Array.from(
        new Set(
          data
            .map((item) => item.name?.trim())
            .filter((name): name is string => Boolean(name && name.includes('radio-browser.info')))
            .map((name) => (name.startsWith('http') ? name : `https://${name}`))
        )
      );

      if (hosts.length > 0) {
        // Shuffle slightly to spread load across mirrors per Radio Browser recommendations
        for (let i = hosts.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [hosts[i], hosts[j]] = [hosts[j], hosts[i]];
        }
        discoveredServers = hosts;
        activeServerIndex = 0;
        lastDiscoveryAt = now;
        return discoveredServers;
      }
    }
  } catch {
    // Fall back to known healthy mirrors
  }

  if (discoveredServers.length === 0) {
    discoveredServers = [...FALLBACK_SERVERS];
  }
  return discoveredServers;
}

async function requestRadioBrowser<T>(path: string): Promise<T> {
  const servers = await discoverApiServers();
  let lastError: Error = new Error('خطا در اتصال به سرورهای رادیو');

  const maxAttempts = Math.min(servers.length, 3);
  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const idx = (activeServerIndex + attempt) % servers.length;
    const baseUrl = servers[idx];
    try {
      const res = await fetchWithTimeout(`${baseUrl}${path}`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const json = (await res.json()) as T;
      activeServerIndex = idx;
      return json;
    } catch (err) {
      lastError = err instanceof Error ? err : new Error('Network error');
    }
  }

  throw lastError;
}

function normalizeStation(raw: Partial<RadioStation>): RadioStation | null {
  const uuid = raw.stationuuid?.trim();
  const name = raw.name?.trim();
  const resolved = (raw.url_resolved || raw.url || '').trim();
  if (!uuid || !name || !resolved) return null;
  if (!resolved.startsWith('http://') && !resolved.startsWith('https://')) return null;

  return {
    stationuuid: uuid,
    name: name.replace(/\s+/g, ' '),
    country: raw.country?.trim() || '',
    countrycode: (raw.countrycode || '').trim().toUpperCase(),
    language: raw.language?.trim() || '',
    tags: raw.tags?.trim() || '',
    favicon: raw.favicon?.trim() || '',
    url: (raw.url || resolved).trim(),
    url_resolved: resolved,
    codec: (raw.codec || '').trim().toUpperCase(),
    bitrate: typeof raw.bitrate === 'number' && Number.isFinite(raw.bitrate) ? raw.bitrate : 0,
    votes: typeof raw.votes === 'number' && Number.isFinite(raw.votes) ? raw.votes : 0,
    lastcheckok: typeof raw.lastcheckok === 'number' ? raw.lastcheckok : 1,
    lastchecktime: raw.lastchecktime || '',
    homepage: raw.homepage || '',
  };
}

function applyQualitySort(
  stations: RadioStation[],
  quality: AudioQualityPreference
): RadioStation[] {
  const list = [...stations];
  if (quality === 'saver') {
    list.sort((a, b) => {
      const aSaver = a.bitrate > 0 && a.bitrate <= 96 ? 1 : 0;
      const bSaver = b.bitrate > 0 && b.bitrate <= 96 ? 1 : 0;
      if (aSaver !== bSaver) return bSaver - aSaver;
      return b.votes - a.votes;
    });
  } else if (quality === 'high') {
    list.sort((a, b) => {
      const aHigh = a.bitrate >= 128 ? 1 : 0;
      const bHigh = b.bitrate >= 128 ? 1 : 0;
      if (aHigh !== bHigh) return bHigh - aHigh;
      return b.bitrate - a.bitrate || b.votes - a.votes;
    });
  }
  return list;
}

function sortStationsLocally(
  stations: RadioStation[],
  sort: StationSortOption,
  quality: AudioQualityPreference
): RadioStation[] {
  if (sort === 'name') {
    return [...stations].sort((a, b) => a.name.localeCompare(b.name));
  }
  if (sort === 'bitrate') {
    return [...stations].sort((a, b) => b.bitrate - a.bitrate || b.votes - a.votes);
  }
  const byVotes = [...stations].sort((a, b) => b.votes - a.votes);
  return applyQualitySort(byVotes, quality);
}

function cleanAndDeduplicateStations(
  rawList: Partial<RadioStation>[],
  quality: AudioQualityPreference = 'auto',
  preserveOrder = false
): RadioStation[] {
  const seenUrls = new Set<string>();
  const seenNames = new Set<string>();
  const cleaned: RadioStation[] = [];

  for (const item of rawList) {
    if (item.lastcheckok === 0) continue;
    const st = normalizeStation(item);
    if (!st) continue;

    // Exclude unsupported raw playlist/non-audio protocols
    const lowerUrl = st.url_resolved.toLowerCase();
    if (lowerUrl.endsWith('.pls') || lowerUrl.endsWith('.asx') || lowerUrl.startsWith('mms://')) {
      continue;
    }

    const urlKey = lowerUrl.replace(/^https?:\/\//, '').replace(/\/+$/, '');
    const nameKey = `${st.countrycode}:${st.name.toLowerCase()}`;
    if (seenUrls.has(urlKey) || seenNames.has(nameKey)) continue;

    seenUrls.add(urlKey);
    seenNames.add(nameKey);
    cleaned.push(st);
  }

  return preserveOrder ? cleaned : applyQualitySort(cleaned, quality);
}

export interface CountryStationCountsMap {
  [countryCode: string]: number;
}

/**
 * Fetches real station counts per ISO 3166-1 alpha-2 country code from Radio Browser.
 * Falls back to cached SQLite counts when offline.
 */
export async function fetchAllCountryStationCounts(): Promise<CountryStationCountsMap> {
  try {
    const data = await requestRadioBrowser<{ iso_3166_1?: string; stationcount?: number }[]>(
      '/json/countries?hidebroken=true'
    );
    const map: CountryStationCountsMap = {};
    for (const item of data) {
      const code = item.iso_3166_1?.trim().toUpperCase();
      const count = item.stationcount ?? 0;
      if (code && code.length === 2) {
        map[code] = (map[code] ?? 0) + count;
      }
    }
    if (Object.keys(map).length > 0) {
      cacheCountryCounts(map).catch(() => {});
    }
    return map;
  } catch (error) {
    const cached = await getCachedCountryCounts();
    if (cached && Object.keys(cached).length > 0) {
      return cached;
    }
    throw error;
  }
}

export interface FetchCountryStationsParams {
  countryCode: string;
  offset?: number;
  limit?: number;
  sort?: StationSortOption;
  search?: string;
  quality?: AudioQualityPreference;
}

export async function fetchStationsByCountry({
  countryCode,
  offset = 0,
  limit = 60,
  sort = 'votes',
  search = '',
  quality = 'auto',
}: FetchCountryStationsParams): Promise<{
  stations: RadioStation[];
  fromCache: boolean;
  hasMore: boolean;
}> {
  const code = countryCode.toUpperCase();
  const orderParam = sort === 'name' ? 'name' : sort === 'bitrate' ? 'bitrate' : 'votes';
  const reverseParam = sort === 'name' ? 'false' : 'true';
  const query = new URLSearchParams({
    countrycode: code,
    hidebroken: 'true',
    order: orderParam,
    reverse: reverseParam,
    limit: String(limit),
    offset: String(offset),
  });
  if (search.trim()) {
    query.set('name', search.trim());
  }

  try {
    const raw = await requestRadioBrowser<Partial<RadioStation>[]>(
      `/json/stations/search?${query.toString()}`
    );
    // Preserve explicit sort order for 'name' and 'bitrate'; apply quality preference only on default 'votes' sort
    const preserveOrder = sort === 'name' || sort === 'bitrate';
    const stations = cleanAndDeduplicateStations(raw, quality, preserveOrder);
    if (offset === 0 && !search.trim() && stations.length > 0) {
      // Cache silently for offline access
      cacheStationsForCountry(code, stations).catch(() => {});
    }
    return { stations, fromCache: false, hasMore: raw.length >= limit };
  } catch (error) {
    // Offline or server failure fallback to local SQLite cache
    if (offset === 0) {
      const cached = await getCachedStationsByCountry(code);
      if (cached.length > 0) {
        const filtered = search.trim()
          ? cached.filter((s) => s.name.toLowerCase().includes(search.trim().toLowerCase()))
          : cached;
        return {
          stations: sortStationsLocally(filtered, sort, quality),
          fromCache: true,
          hasMore: false,
        };
      }
    }
    throw error;
  }
}

export async function fetchPopularGlobalStations(
  limit = 16,
  quality: AudioQualityPreference = 'auto'
): Promise<RadioStation[]> {
  try {
    const raw = await requestRadioBrowser<Partial<RadioStation>[]>(
      `/json/stations/search?order=clickcount&reverse=true&hidebroken=true&limit=${limit * 2}`
    );
    const cleaned = cleanAndDeduplicateStations(raw, quality).slice(0, limit);
    if (cleaned.length > 0) {
      cachePopularStations(cleaned).catch(() => {});
    }
    return cleaned;
  } catch (error) {
    const cached = await getCachedPopularStations();
    if (cached.length > 0) {
      return applyQualitySort(cached, quality).slice(0, limit);
    }
    throw error;
  }
}

/**
 * Searches radio stations globally by name or tag across all countries.
 */
export async function searchGlobalStations(
  searchText: string,
  limit = 40,
  quality: AudioQualityPreference = 'auto'
): Promise<RadioStation[]> {
  const trimmed = searchText.trim();
  if (trimmed.length < 2) return [];
  const query = new URLSearchParams({
    name: trimmed,
    hidebroken: 'true',
    order: 'votes',
    reverse: 'true',
    limit: String(limit),
  });
  const raw = await requestRadioBrowser<Partial<RadioStation>[]>(
    `/json/stations/search?${query.toString()}`
  );
  return cleanAndDeduplicateStations(raw, quality);
}

/**
 * Looks up a single station's latest metadata/stream URL by UUID (useful when a saved favorite URL goes stale).
 */
export async function fetchStationByUuid(stationuuid: string): Promise<RadioStation | null> {
  try {
    const raw = await requestRadioBrowser<Partial<RadioStation>[]>(
      `/json/stations/byuuid/${encodeURIComponent(stationuuid)}`
    );
    if (!Array.isArray(raw) || raw.length === 0) return null;
    return normalizeStation(raw[0]);
  } catch {
    return null;
  }
}

/**
 * Reports station play click back to Radio Browser (recommended by Radio Browser API guidelines).
 */
export async function reportStationClick(stationuuid: string): Promise<void> {
  try {
    const servers = await discoverApiServers();
    const baseUrl = servers[activeServerIndex] ?? FALLBACK_SERVERS[0];
    await fetchWithTimeout(`${baseUrl}/json/url/${encodeURIComponent(stationuuid)}`, 4000);
  } catch {
    // Non-critical telemetry
  }
}

/**
 * Maps real Radio Browser comma-separated tags to Persian genre categories.
 */
export function matchesGenreCategory(
  station: RadioStation,
  categoryId: GenreCategoryId
): boolean {
  if (categoryId === 'all') return true;
  const tagString = `${station.tags || ''} ${station.name || ''}`.toLowerCase();

  if (categoryId === 'other') {
    // Matches stations that don't belong to any specific named genre category
    for (const cat of GENRE_CATEGORIES) {
      if (cat.id === 'all' || cat.id === 'other') continue;
      if (cat.tags.some((t) => tagString.includes(t))) {
        return false;
      }
    }
    return true;
  }

  const category = GENRE_CATEGORIES.find((c) => c.id === categoryId);
  if (!category) return true;
  return category.tags.some((t) => tagString.includes(t));
}
