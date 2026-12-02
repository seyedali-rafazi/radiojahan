import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import {
  fetchAllCountryStationCounts,
  fetchPopularGlobalStations,
  fetchStationsByCountry,
  searchGlobalStations,
} from '@/services/api/radioBrowser';
import { useAppStore } from '@/store/useAppStore';
import { StationSortOption } from '@/types/radio';

export const RADIO_QUERY_KEYS = {
  countryCounts: ['radio', 'country-counts'] as const,
  popularGlobal: (quality: string) => ['radio', 'popular-global', quality] as const,
  countryStations: (code: string, sort: StationSortOption, search: string, quality: string) =>
    ['radio', 'country-stations', code.toUpperCase(), sort, search, quality] as const,
  globalSearch: (query: string, quality: string) =>
    ['radio', 'global-search', query.toLowerCase(), quality] as const,
};

/**
 * Fetches real station counts for all ISO-2 countries in one cached request.
 */
export function useCountryStationCounts() {
  return useQuery({
    queryKey: RADIO_QUERY_KEYS.countryCounts,
    queryFn: fetchAllCountryStationCounts,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 2,
  });
}

/**
 * Fetches top real global radio stations for the Explore screen.
 */
export function usePopularGlobalStations(limit = 16) {
  const quality = useAppStore((s) => s.settings.audioQuality);
  return useQuery({
    queryKey: RADIO_QUERY_KEYS.popularGlobal(quality),
    queryFn: () => fetchPopularGlobalStations(limit, quality),
    staleTime: 15 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 2,
  });
}

/**
 * Searches radio stations globally by name across all countries.
 */
export function useGlobalStationSearch(searchText: string) {
  const quality = useAppStore((s) => s.settings.audioQuality);
  const trimmed = searchText.trim();
  return useQuery({
    queryKey: RADIO_QUERY_KEYS.globalSearch(trimmed, quality),
    queryFn: () => searchGlobalStations(trimmed, 40, quality),
    enabled: trimmed.length >= 2,
    staleTime: 5 * 60 * 1000,
    gcTime: 15 * 60 * 1000,
    retry: 1,
  });
}

const PAGE_SIZE = 50;

/**
 * Paginated, sortable, searchable station list for a specific country code.
 */
export function useCountryStationsInfinite(
  countryCode: string,
  sort: StationSortOption,
  search: string
) {
  const quality = useAppStore((s) => s.settings.audioQuality);

  return useInfiniteQuery({
    queryKey: RADIO_QUERY_KEYS.countryStations(countryCode, sort, search, quality),
    initialPageParam: 0,
    queryFn: ({ pageParam }) =>
      fetchStationsByCountry({
        countryCode,
        offset: pageParam,
        limit: PAGE_SIZE,
        sort,
        search,
        quality,
      }),
    getNextPageParam: (lastPage, allPages) => {
      if (lastPage.fromCache || !lastPage.hasMore) return undefined;
      return allPages.length * PAGE_SIZE;
    },
    enabled: Boolean(countryCode && countryCode.length === 2),
    staleTime: 10 * 60 * 1000,
    gcTime: 30 * 60 * 1000,
    retry: 2,
  });
}
