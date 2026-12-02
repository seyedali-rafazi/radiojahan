import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, LAYOUT, RADIUS, SPACING } from '@/constants/theme';
import { AppHeader } from '@/components/layout/AppHeader';
import { CosmicBackground } from '@/components/ui/CosmicBackground';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { CountryPickerModal } from '@/components/ui/CountryPickerModal';
import { CountrySearchBar } from '@/components/ui/CountrySearchBar';
import { GenreFilter } from '@/components/ui/GenreFilter';
import {
  EmptyState,
  ErrorState,
  LoadingState,
  OfflineBanner,
} from '@/components/ui/StateViews';
import { StationListItem } from '@/components/ui/StationListItem';
import { CountryItem, getCountryByCode } from '@/features/countries/data/countries';
import { MiniPlayer } from '@/features/player/components/MiniPlayer';
import {
  useCountryStationCounts,
  useCountryStationsInfinite,
} from '@/features/radio/hooks/useRadioQueries';
import { FA, GenreCategoryId } from '@/localization/fa';
import { matchesGenreCategory } from '@/services/api/radioBrowser';
import { useAppStore } from '@/store/useAppStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { RadioStation, StationSortOption } from '@/types/radio';
import { formatPersianNumber, toPersianDigits } from '@/utils/persian';
import { RTL_CONTAINER_STYLE, rtlTextStyle } from '@/utils/rtl';

const EARTH_HORIZON_IMAGE = require('../../../assets/images/earth-horizon.jpg');

const SORT_OPTIONS: { id: StationSortOption; label: string }[] = [
  { id: 'votes', label: FA.common.sortPopular },
  { id: 'bitrate', label: FA.common.sortBitrate },
  { id: 'name', label: FA.common.sortName },
];

export default function CountryStationsScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const countryCode = (code || 'DE').toUpperCase();
  const country = getCountryByCode(countryCode);

  const [selectedGenre, setSelectedGenre] = useState<GenreCategoryId>('all');
  const [sort, setSort] = useState<StationSortOption>('votes');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [showCountryPicker, setShowCountryPicker] = useState(false);

  const favoriteIds = useAppStore((s) => s.favoriteIds);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const selectCountry = useAppStore((s) => s.selectCountry);
  const addRecentCountrySearch = useAppStore((s) => s.addRecentCountrySearch);
  const isOffline = useAppStore((s) => s.isOffline);

  const currentStation = usePlayerStore((s) => s.currentStation);
  const playbackState = usePlayerStore((s) => s.playbackState);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);

  // Sync selected country cleanly
  useEffect(() => {
    selectCountry(countryCode, false);
  }, [countryCode, selectCountry]);

  // Debounce station search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const { data: countsMap } = useCountryStationCounts();
  const {
    data,
    isLoading,
    isError,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    refetch,
    isRefetching,
  } = useCountryStationsInfinite(countryCode, sort, debouncedSearch);

  const allStations = useMemo<RadioStation[]>(() => {
    if (!data?.pages) return [];
    const seen = new Set<string>();
    const list: RadioStation[] = [];
    for (const page of data.pages) {
      for (const st of page.stations) {
        if (!seen.has(st.stationuuid)) {
          seen.add(st.stationuuid);
          list.push(st);
        }
      }
    }
    return list;
  }, [data]);

  const isFromCache = Boolean(data?.pages?.[0]?.fromCache);

  const filteredStations = useMemo(() => {
    if (selectedGenre === 'all') return allStations;
    return allStations.filter((st) => matchesGenreCategory(st, selectedGenre));
  }, [allStations, selectedGenre]);

  const loadedPagesCount = data?.pages?.length ?? 0;

  // When a genre filter yields too few stations on page 1, automatically fetch up to 3 pages
  useEffect(() => {
    if (
      selectedGenre !== 'all' &&
      filteredStations.length < 8 &&
      hasNextPage &&
      !isFetchingNextPage &&
      !isLoading &&
      loadedPagesCount < 3
    ) {
      void fetchNextPage();
    }
  }, [
    selectedGenre,
    filteredStations.length,
    hasNextPage,
    isFetchingNextPage,
    isLoading,
    loadedPagesCount,
    fetchNextPage,
  ]);

  const totalApiCount = countsMap?.[countryCode];
  const displayCount =
    selectedGenre === 'all' && !debouncedSearch && typeof totalApiCount === 'number'
      ? totalApiCount
      : filteredStations.length;

  const handlePlayStation = useCallback(
    (station: RadioStation) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (currentStation?.stationuuid === station.stationuuid) {
        void togglePlayPause();
      } else {
        void playStation(station, filteredStations);
      }
    },
    [currentStation?.stationuuid, filteredStations, playStation, togglePlayPause]
  );

  const handleLoadMore = useCallback(() => {
    if (hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage]);

  const handleSelectCountry = (chosen: CountryItem) => {
    setShowCountryPicker(false);
    if (chosen.code === countryCode) return;
    selectCountry(chosen.code, true);
    void addRecentCountrySearch(chosen.code);
    setSelectedGenre('all');
    setSearchInput('');
    setDebouncedSearch('');
    router.replace(`/country/${chosen.code}`);
  };

  const handleOpenPicker = () => {
    Haptics.selectionAsync().catch(() => {});
    setShowCountryPicker(true);
  };

  const titleText = `${FA.country.titlePrefix} ${country?.nameFa ?? countryCode}`;
  const bottomSpace =
    Math.max(insets.bottom, 12) + (currentStation ? LAYOUT.miniPlayerHeight + SPACING.md : 12);

  return (
    <CosmicBackground>
      <View style={{ paddingTop: insets.top }}>
        {isOffline ? <OfflineBanner /> : null}
        <AppHeader
          title={titleText}
          showBack
          onBack={() => router.back()}
          endSlot={
            <Pressable
              onPress={handleOpenPicker}
              hitSlop={8}
              style={({ pressed }) => [styles.headerCountryBtn, pressed && styles.pressed]}
              accessibilityLabel={FA.country.changeCountry}
            >
              <CountryFlag code={countryCode} size="sm" />
            </Pressable>
          }
        />
      </View>

      <FlatList
        data={filteredStations}
        keyExtractor={(item) => item.stationuuid}
        contentContainerStyle={[styles.listContent, { paddingBottom: bottomSpace }]}
        showsVerticalScrollIndicator={false}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.4}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => void refetch()}
            tintColor={COLORS.neonBlue}
            colors={[COLORS.neonBlue]}
          />
        }
        ListHeaderComponent={
          <View style={[styles.headerBlock, RTL_CONTAINER_STYLE]}>
            {/* Atmospheric Country Hero Banner */}
            <View style={styles.heroCard}>
              <Image source={EARTH_HORIZON_IMAGE} style={styles.heroImage} resizeMode="cover" />
              <LinearGradient
                colors={['rgba(5, 9, 20, 0.25)', 'rgba(8, 15, 29, 0.68)', 'rgba(5, 9, 20, 0.96)']}
                locations={[0, 0.55, 1]}
                style={StyleSheet.absoluteFill}
              />

              <View style={styles.heroInner}>
                <View style={styles.heroTopRow}>
                  <View style={styles.heroBadgesRow}>
                    <View style={styles.regionPill}>
                      <Ionicons name="location-outline" size={12} color={COLORS.neonBlue} />
                      <Text style={styles.regionText}>
                        {country?.regionFa ?? 'جهان'} • {countryCode}
                      </Text>
                    </View>

                    {isFromCache ? (
                      <View style={styles.cachePill}>
                        <Text style={styles.cachePillText}>نسخه آفلاین</Text>
                      </View>
                    ) : null}
                  </View>

                  <Pressable
                    onPress={handleOpenPicker}
                    hitSlop={6}
                    style={({ pressed }) => [styles.changeCountryBtn, pressed && styles.pressed]}
                  >
                    <Ionicons name="earth-outline" size={14} color={COLORS.neonBlue} />
                    <Text style={styles.changeCountryText}>{FA.country.changeCountry}</Text>
                    <Ionicons name="chevron-down" size={13} color={COLORS.neonBlue} />
                  </Pressable>
                </View>

                <View style={styles.heroBottomRow}>
                  <CountryFlag code={countryCode} size="lg" />
                  <View style={styles.heroTitles}>
                    <Text style={[styles.heroCountryName, rtlTextStyle()]} numberOfLines={1}>
                      {country?.nameFa ?? countryCode}
                    </Text>
                    <View style={styles.heroCountRow}>
                      <Ionicons name="radio" size={13} color={COLORS.neonBlue} />
                      <Text style={[styles.heroCountText, rtlTextStyle()]} numberOfLines={1}>
                        {formatPersianNumber(displayCount)} {FA.common.stationsUnit}
                      </Text>
                      {country ? (
                        <Text style={styles.heroCoords} numberOfLines={1}>
                          • {toPersianDigits(country.lat.toFixed(1))}°,{' '}
                          {toPersianDigits(country.lng.toFixed(1))}°
                        </Text>
                      ) : null}
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Station Search + Sort Controls */}
            <View style={styles.controlsWrap}>
              <CountrySearchBar
                value={searchInput}
                onChangeText={setSearchInput}
                onClear={() => setSearchInput('')}
                placeholder={FA.country.searchStationsPlaceholder}
              />

              <View style={styles.sortRow}>
                {SORT_OPTIONS.map((opt) => {
                  const active = sort === opt.id;
                  return (
                    <Pressable
                      key={opt.id}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setSort(opt.id);
                      }}
                      style={[styles.sortChip, active && styles.sortChipActive]}
                    >
                      <Text style={[styles.sortText, active && styles.sortTextActive]}>
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Horizontal Persian Genre Filter Chips */}
            <View style={styles.genreWrap}>
              <GenreFilter selected={selectedGenre} onSelect={setSelectedGenre} />
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isCurrent = currentStation?.stationuuid === item.stationuuid;
          const isPlaying = isCurrent && playbackState === 'playing';
          const isLoadingAudio =
            isCurrent && (playbackState === 'connecting' || playbackState === 'buffering');
          return (
            <View style={styles.rowPadding}>
              <StationListItem
                station={item}
                isCurrent={isCurrent}
                isPlaying={isPlaying}
                isLoading={isLoadingAudio}
                isFavorite={Boolean(favoriteIds[item.stationuuid])}
                onPress={() => handlePlayStation(item)}
                onToggleFavorite={() => void toggleFavorite(item)}
              />
            </View>
          );
        }}
        ListEmptyComponent={
          isLoading || (selectedGenre !== 'all' && isFetchingNextPage) ? (
            <LoadingState />
          ) : isError ? (
            <ErrorState onRetry={() => void refetch()} />
          ) : (
            <EmptyState
              icon="radio-outline"
              title={FA.country.emptyTitle}
              subtitle={FA.country.emptySubtitle}
              actionLabel={
                selectedGenre !== 'all' && hasNextPage
                  ? FA.country.loadMore
                  : selectedGenre !== 'all' || searchInput
                    ? FA.common.all
                    : undefined
              }
              onAction={
                selectedGenre !== 'all' && hasNextPage
                  ? () => void fetchNextPage()
                  : selectedGenre !== 'all' || searchInput
                    ? () => {
                        setSelectedGenre('all');
                        setSearchInput('');
                      }
                    : undefined
              }
            />
          )
        }
        ListFooterComponent={
          isFetchingNextPage ? (
            <View style={styles.footerLoader}>
              <ActivityIndicator size="small" color={COLORS.neonBlue} />
            </View>
          ) : undefined
        }
      />

      {/* Persistent Mini Player docked cleanly at bottom */}
      {currentStation ? (
        <View
          style={[styles.miniPlayerDock, { paddingBottom: Math.max(insets.bottom, 10) }]}
          pointerEvents="box-none"
        >
          <MiniPlayer />
        </View>
      ) : null}

      <CountryPickerModal
        visible={showCountryPicker}
        selectedCountryCode={countryCode}
        countsMap={countsMap}
        onSelectCountry={handleSelectCountry}
        onClose={() => setShowCountryPicker(false)}
      />
    </CosmicBackground>
  );
}

const styles = StyleSheet.create({
  headerCountryBtn: {
    padding: 4,
    borderRadius: RADIUS.sm,
    backgroundColor: 'rgba(13, 23, 41, 0.72)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  listContent: {
    flexGrow: 1,
  },
  headerBlock: {
    marginBottom: SPACING.xs,
  },
  heroCard: {
    marginHorizontal: SPACING.md,
    height: 158,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: COLORS.border,
    marginBottom: SPACING.sm,
  },
  heroImage: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
  },
  heroInner: {
    flex: 1,
    justifyContent: 'space-between',
    padding: SPACING.md,
  },
  heroTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: SPACING.xs,
  },
  heroBadgesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexShrink: 1,
  },
  regionPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(10, 20, 38, 0.82)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  regionText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  cachePill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(245, 158, 11, 0.2)',
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.45)',
  },
  cachePillText: {
    fontFamily: FONTS.medium,
    fontSize: 10.5,
    color: '#FDE68A',
  },
  changeCountryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(12, 31, 61, 0.9)',
    borderWidth: 1,
    borderColor: COLORS.borderActive,
  },
  changeCountryText: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    color: COLORS.neonBlue,
  },
  heroBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  heroTitles: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  heroCountryName: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    color: COLORS.textPrimary,
  },
  heroCountRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'nowrap',
  },
  heroCountText: {
    flexShrink: 1,
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.neonBlue,
  },
  heroCoords: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  controlsWrap: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.xs,
    marginTop: 2,
  },
  sortChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  sortChipActive: {
    borderColor: COLORS.borderActive,
    backgroundColor: 'rgba(22, 139, 255, 0.16)',
  },
  sortText: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  sortTextActive: {
    color: COLORS.neonBlue,
    fontFamily: FONTS.semiBold,
  },
  genreWrap: {
    marginTop: SPACING.xs,
  },
  rowPadding: {
    paddingHorizontal: SPACING.md,
  },
  footerLoader: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
  },
  miniPlayerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    direction: 'rtl',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
});
