import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, LAYOUT, RADIUS, SPACING } from '@/constants/theme';
import { CosmicBackground } from '@/components/ui/CosmicBackground';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { CountrySearchBar } from '@/components/ui/CountrySearchBar';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/StateViews';
import { StationListItem } from '@/components/ui/StationListItem';
import {
  CountryItem,
  getCountryByCode,
  searchLocalCountries,
} from '@/features/countries/data/countries';
import { MiniPlayer } from '@/features/player/components/MiniPlayer';
import {
  useCountryStationCounts,
  useGlobalStationSearch,
} from '@/features/radio/hooks/useRadioQueries';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { RadioStation } from '@/types/radio';
import { formatPersianNumber } from '@/utils/persian';
import {
  rtlBackIcon,
  rtlForwardIcon,
  rtlRowDirection,
  rtlTextAlign,
} from '@/utils/rtl';

type SearchMode = 'countries' | 'stations';

export default function CountrySearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [mode, setMode] = useState<SearchMode>('countries');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');

  const selectCountry = useAppStore((s) => s.selectCountry);
  const recentCountrySearches = useAppStore((s) => s.recentCountrySearches);
  const addRecentCountrySearch = useAppStore((s) => s.addRecentCountrySearch);
  const favoriteIds = useAppStore((s) => s.favoriteIds);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);

  const currentStation = usePlayerStore((s) => s.currentStation);
  const playbackState = usePlayerStore((s) => s.playbackState);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(query.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [query]);

  const { data: countsMap } = useCountryStationCounts();
  const {
    data: stationResults = [],
    isLoading: isLoadingStations,
    isError: isStationsError,
    refetch: refetchStations,
  } = useGlobalStationSearch(mode === 'stations' ? debouncedQuery : '');

  const countryResults = useMemo(() => searchLocalCountries(query, 60), [query]);

  const recentCountries = useMemo(
    () =>
      recentCountrySearches
        .map((code) => getCountryByCode(code))
        .filter((c): c is CountryItem => Boolean(c)),
    [recentCountrySearches]
  );

  const handleSelectCountry = useCallback(
    (country: CountryItem) => {
      Haptics.selectionAsync().catch(() => {});
      selectCountry(country.code, true);
      void addRecentCountrySearch(country.code);
      router.replace(`/country/${country.code}`);
    },
    [addRecentCountrySearch, router, selectCountry]
  );

  const handlePlayStation = useCallback(
    (station: RadioStation) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (currentStation?.stationuuid === station.stationuuid) {
        void togglePlayPause();
      } else {
        void playStation(station, stationResults);
      }
    },
    [currentStation?.stationuuid, playStation, stationResults, togglePlayPause]
  );

  const bottomSpace =
    Math.max(insets.bottom, 16) + (currentStation ? LAYOUT.miniPlayerHeight + SPACING.md : 12);

  return (
    <CosmicBackground>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Search Bar Row */}
        <View
          style={[
            styles.topBar,
            { paddingTop: insets.top + SPACING.xs, flexDirection: rtlRowDirection() },
          ]}
        >
          <Pressable
            onPress={() => router.back()}
            hitSlop={10}
            style={({ pressed }) => [styles.backBtn, pressed && styles.pressed]}
          >
            <Ionicons name={rtlBackIcon()} size={22} color={COLORS.textPrimary} />
          </Pressable>

          <View style={styles.searchFlex}>
            <CountrySearchBar
              value={query}
              onChangeText={setQuery}
              onClear={() => setQuery('')}
              placeholder={
                mode === 'countries' ? FA.search.placeholder : FA.search.stationPlaceholder
              }
              autoFocus
            />
          </View>
        </View>

        {/* Mode Switcher: Countries vs Global Stations */}
        <View style={[styles.modeTabs, { flexDirection: rtlRowDirection() }]}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setMode('countries');
            }}
            style={[styles.modeTab, mode === 'countries' && styles.modeTabActive]}
          >
            <Ionicons
              name="earth-outline"
              size={15}
              color={mode === 'countries' ? COLORS.neonBlue : COLORS.textMuted}
            />
            <Text style={[styles.modeTabText, mode === 'countries' && styles.modeTabTextActive]}>
              {FA.search.tabCountries}
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              setMode('stations');
            }}
            style={[styles.modeTab, mode === 'stations' && styles.modeTabActive]}
          >
            <Ionicons
              name="radio-outline"
              size={15}
              color={mode === 'stations' ? COLORS.neonBlue : COLORS.textMuted}
            />
            <Text style={[styles.modeTabText, mode === 'stations' && styles.modeTabTextActive]}>
              {FA.search.tabStations}
            </Text>
          </Pressable>
        </View>

        {mode === 'countries' ? (
          <>
            {/* Recent Country Searches */}
            {query.trim().length === 0 && recentCountries.length > 0 ? (
              <View style={styles.recentSection}>
                <Text style={[styles.sectionLabel, { textAlign: rtlTextAlign() }]}>
                  {FA.search.recentSearches}
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.recentChips}
                >
                  {recentCountries.map((item) => (
                    <Pressable
                      key={item.code}
                      onPress={() => handleSelectCountry(item)}
                      style={({ pressed }) => [
                        styles.recentChip,
                        { flexDirection: rtlRowDirection() },
                        pressed && styles.pressed,
                      ]}
                    >
                      <Text style={styles.recentFlag}>{item.flag}</Text>
                      <Text style={styles.recentName}>{item.nameFa}</Text>
                    </Pressable>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            <Text
              style={[styles.sectionLabel, styles.resultsHeading, { textAlign: rtlTextAlign() }]}
            >
              {query.trim().length > 0 ? FA.search.resultsHeading : FA.search.popularCountries}
            </Text>

            <FlatList
              data={countryResults}
              keyExtractor={(item) => item.code}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              contentContainerStyle={[styles.listContent, { paddingBottom: bottomSpace }]}
              renderItem={({ item }) => {
                const count = countsMap?.[item.code];
                return (
                  <Pressable
                    onPress={() => handleSelectCountry(item)}
                    style={({ pressed }) => [
                      styles.countryRow,
                      { flexDirection: rtlRowDirection() },
                      pressed && styles.rowPressed,
                    ]}
                  >
                    <CountryFlag code={item.code} size="md" />

                    <View style={styles.countryInfo}>
                      <Text style={[styles.countryName, { textAlign: rtlTextAlign() }]}>
                        {item.nameFa}
                      </Text>
                      <Text style={[styles.countrySub, { textAlign: rtlTextAlign() }]}>
                        {item.nameEn}
                        {typeof count === 'number'
                          ? ` • ${formatPersianNumber(count)} ${FA.common.stationsUnit}`
                          : ''}
                      </Text>
                    </View>

                    <Ionicons name={rtlForwardIcon()} size={18} color={COLORS.textMuted} />
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <EmptyState
                  icon="search-outline"
                  title={FA.search.emptyTitle}
                  subtitle={FA.search.emptySubtitle}
                />
              }
            />
          </>
        ) : (
          <FlatList
            data={debouncedQuery.length >= 2 ? stationResults : []}
            keyExtractor={(item) => item.stationuuid}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[styles.listContent, { paddingBottom: bottomSpace }]}
            renderItem={({ item }) => {
              const isCurrent = currentStation?.stationuuid === item.stationuuid;
              const isPlaying = isCurrent && playbackState === 'playing';
              const isLoading =
                isCurrent && (playbackState === 'connecting' || playbackState === 'buffering');
              return (
                <StationListItem
                  station={item}
                  isCurrent={isCurrent}
                  isPlaying={isPlaying}
                  isLoading={isLoading}
                  isFavorite={Boolean(favoriteIds[item.stationuuid])}
                  showCountry
                  onPress={() => handlePlayStation(item)}
                  onToggleFavorite={() => void toggleFavorite(item)}
                />
              );
            }}
            ListEmptyComponent={
              debouncedQuery.length < 2 ? (
                <EmptyState
                  icon="radio-outline"
                  title={FA.search.stationPromptTitle}
                  subtitle={FA.search.stationPromptSubtitle}
                />
              ) : isLoadingStations ? (
                <LoadingState />
              ) : isStationsError ? (
                <ErrorState onRetry={() => void refetchStations()} />
              ) : (
                <EmptyState
                  icon="search-outline"
                  title={FA.search.stationEmptyTitle}
                  subtitle={FA.search.stationEmptySubtitle}
                />
              )
            }
          />
        )}
      </KeyboardAvoidingView>

      {currentStation ? (
        <View
          style={[styles.miniPlayerDock, { paddingBottom: Math.max(insets.bottom, 10) }]}
          pointerEvents="box-none"
        >
          <MiniPlayer />
        </View>
      ) : null}
    </CosmicBackground>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  topBar: {
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
    gap: SPACING.xs,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchFlex: {
    flex: 1,
  },
  modeTabs: {
    marginHorizontal: SPACING.md,
    marginBottom: SPACING.sm,
    padding: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
    borderRadius: RADIUS.pill,
  },
  modeTabActive: {
    backgroundColor: 'rgba(22, 139, 255, 0.2)',
    borderWidth: 1,
    borderColor: COLORS.borderActive,
  },
  modeTabText: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  modeTabTextActive: {
    fontFamily: FONTS.bold,
    color: COLORS.neonBlue,
  },
  recentSection: {
    marginBottom: SPACING.xs,
  },
  sectionLabel: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.neonBlue,
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xs,
  },
  resultsHeading: {
    marginTop: SPACING.xs,
  },
  recentChips: {
    paddingHorizontal: SPACING.md,
    gap: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  recentChip: {
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  recentFlag: {
    fontSize: 15,
  },
  recentName: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    flexGrow: 1,
  },
  countryRow: {
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    marginBottom: 9,
  },
  countryInfo: {
    flex: 1,
    gap: 2,
  },
  countryName: {
    fontFamily: FONTS.bold,
    fontSize: 14.5,
    color: COLORS.textPrimary,
  },
  countrySub: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
  },
  pressed: {
    opacity: 0.78,
  },
  rowPressed: {
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
    borderColor: COLORS.borderActive,
  },
  miniPlayerDock: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
