import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, LAYOUT, RADIUS, SPACING } from '@/constants/theme';
import { CosmicBackground } from '@/components/ui/CosmicBackground';
import { CountryInfoPanel } from '@/components/ui/CountryInfoPanel';
import { CountrySearchBar } from '@/components/ui/CountrySearchBar';
import { OfflineBanner } from '@/components/ui/StateViews';
import { StationCard } from '@/components/ui/StationCard';
import { getCountryByCode } from '@/features/countries/data/countries';
import { EarthGlobe } from '@/features/globe/components/EarthGlobe';
import { EarthGlobeHandle, GlobeSelectedCountryPayload } from '@/features/globe/types/globe';
import {
  useCountryStationCounts,
  usePopularGlobalStations,
} from '@/features/radio/hooks/useRadioQueries';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { RadioStation } from '@/types/radio';
import { isNativeRTL, rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  const globeRef = useRef<EarthGlobeHandle>(null);
  const [isGlobeInteracting, setIsGlobeInteracting] = useState(false);

  const selectedCountryCode = useAppStore((s) => s.selectedCountryCode);
  const globeSelectionSeq = useAppStore((s) => s.globeSelectionSeq);
  const selectCountry = useAppStore((s) => s.selectCountry);
  const favoriteIds = useAppStore((s) => s.favoriteIds);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const isOffline = useAppStore((s) => s.isOffline);

  const currentStation = usePlayerStore((s) => s.currentStation);
  const playbackState = usePlayerStore((s) => s.playbackState);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);

  const {
    data: countsMap,
    isLoading: isLoadingCounts,
    isError: isCountsError,
    isRefetching: isRefetchingCounts,
    refetch: refetchCounts,
  } = useCountryStationCounts();
  const {
    data: popularStations = [],
    isLoading: isLoadingPopular,
    isError: isPopularError,
    isRefetching: isRefetchingPopular,
    refetch: refetchPopular,
  } = usePopularGlobalStations(14);

  const handleRefreshAll = useCallback(() => {
    void Promise.all([refetchCounts(), refetchPopular()]);
  }, [refetchCounts, refetchPopular]);

  // Sync globe camera when a country is chosen from Search or Map screen
  useEffect(() => {
    if (globeSelectionSeq === 0) return;
    const country = getCountryByCode(selectedCountryCode);
    if (country && globeRef.current) {
      globeRef.current.flyToCountry(country.code, country.lat, country.lng, country.nameFa, 2.0);
    }
  }, [globeSelectionSeq, selectedCountryCode]);

  const handleGlobeCountrySelected = useCallback(
    (payload: GlobeSelectedCountryPayload) => {
      Haptics.selectionAsync().catch(() => {});
      selectCountry(payload.code, false);
    },
    [selectCountry]
  );

  const handleViewStations = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push(`/country/${selectedCountryCode}`);
  }, [router, selectedCountryCode]);

  const handlePlayStation = useCallback(
    (station: RadioStation) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (currentStation?.stationuuid === station.stationuuid) {
        void togglePlayPause();
      } else {
        void playStation(station, popularStations);
      }
    },
    [currentStation?.stationuuid, playStation, popularStations, togglePlayPause]
  );

  // Responsive globe height adapting gracefully across small & large phones
  const hasMiniPlayer = Boolean(currentStation);
  const bottomReserve =
    LAYOUT.bottomNavHeight +
    Math.max(insets.bottom, 10) +
    (hasMiniPlayer ? LAYOUT.miniPlayerHeight + SPACING.sm : SPACING.sm);

  const globeHeight = Math.max(230, Math.min(340, Math.round(screenHeight * 0.36)));
  const selectedCount = countsMap ? (countsMap[selectedCountryCode] ?? 0) : undefined;

  return (
    <CosmicBackground>
      <View style={[styles.safeTop, { paddingTop: insets.top }]}>
        {isOffline ? <OfflineBanner /> : null}

        {/* Top Header matching Explore reference */}
        <View style={[styles.header, { flexDirection: rtlRowDirection() }]}>
          <Pressable
            onPress={() => router.push('/map')}
            hitSlop={8}
            style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}
            accessibilityLabel={FA.explore.openFullMap}
          >
            <Ionicons name="globe-outline" size={20} color={COLORS.neonBlue} />
          </Pressable>

          <View style={styles.brandCenter}>
            <Text style={styles.brandTitle}>{FA.appName}</Text>
            <Text style={styles.brandSubtitle}>{FA.appTagline}</Text>
          </View>

          <Pressable
            onPress={() => router.navigate('/settings')}
            hitSlop={8}
            style={({ pressed }) => [styles.headerBtn, pressed && styles.pressed]}
            accessibilityLabel={FA.nav.settings}
          >
            <Ionicons name="settings-outline" size={20} color={COLORS.textSecondary} />
          </Pressable>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: bottomReserve + 16 }]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!isGlobeInteracting}
        nestedScrollEnabled
        refreshControl={
          <RefreshControl
            refreshing={isRefetchingPopular || isRefetchingCounts}
            onRefresh={handleRefreshAll}
            tintColor={COLORS.neonBlue}
            colors={[COLORS.neonBlue]}
          />
        }
      >
        {/* Country Search Field */}
        <View style={styles.searchSection}>
          <CountrySearchBar
            editable={false}
            placeholder={FA.explore.searchPlaceholder}
            onPress={() => router.push('/search')}
          />
        </View>

        {/* Interactive 3D MapLibre Earth — Visual Centerpiece */}
        <View style={[styles.globeWrap, { height: globeHeight }]}>
          <EarthGlobe
            ref={globeRef}
            selectedCountryCode={selectedCountryCode}
            initialZoom={1.32}
            showMarkerLabel={false}
            onCountrySelected={handleGlobeCountrySelected}
            onInteractionChange={setIsGlobeInteracting}
          />

          {/* Compact floating globe quick actions */}
          <View style={styles.globeControls}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                globeRef.current?.resetGlobe();
              }}
              style={({ pressed }) => [styles.globePillBtn, pressed && styles.pressed]}
              accessibilityLabel={FA.explore.resetGlobe}
            >
              <Ionicons name="locate-outline" size={16} color={COLORS.neonBlue} />
            </Pressable>
            <Pressable
              onPress={() => router.push('/map')}
              style={({ pressed }) => [styles.globePillBtn, pressed && styles.pressed]}
              accessibilityLabel={FA.explore.openFullMap}
            >
              <Ionicons name="expand-outline" size={15} color={COLORS.textPrimary} />
            </Pressable>
          </View>
        </View>

        {/* Floating Glass Selected Country Info Panel */}
        <View style={styles.countryPanelSection}>
          <CountryInfoPanel
            countryCode={selectedCountryCode}
            stationCount={selectedCount}
            isLoadingCount={isLoadingCounts}
            isCountError={isCountsError}
            onRetryCount={() => void refetchCounts()}
            onViewStations={handleViewStations}
          />
        </View>

        {/* Popular Global Stations Section */}
        <View style={styles.popularSection}>
          <View style={[styles.sectionHeader, { flexDirection: rtlRowDirection() }]}>
            <View style={[styles.sectionTitleRow, { flexDirection: rtlRowDirection() }]}>
              <Ionicons name="star" size={14} color={COLORS.neonBlue} />
              <Text style={[styles.sectionTitle, { textAlign: rtlTextAlign() }]}>
                {FA.explore.popularStations}
              </Text>
            </View>

            <Pressable
              onPress={() => router.navigate('/favorites')}
              hitSlop={8}
              style={[styles.favShortcut, { flexDirection: rtlRowDirection() }]}
            >
              <Ionicons name="heart" size={13} color={COLORS.neonBlue} />
              <Text style={styles.favShortcutText}>{FA.nav.favorites}</Text>
            </Pressable>
          </View>

          {isLoadingPopular ? (
            <View style={styles.popularLoading}>
              <ActivityIndicator size="small" color={COLORS.neonBlue} />
              <Text style={styles.popularLoadingText}>{FA.country.loadingStations}</Text>
            </View>
          ) : isPopularError && popularStations.length === 0 ? (
            <Pressable onPress={() => refetchPopular()} style={styles.popularErrorBox}>
              <Ionicons name="refresh" size={15} color={COLORS.neonBlue} />
              <Text style={styles.popularErrorText}>
                بارگذاری ایستگاه‌های محبوب ناموفق بود — برای تلاش مجدد لمس کنید
              </Text>
            </Pressable>
          ) : (
            <FlatList
              data={popularStations}
              keyExtractor={(item) => item.stationuuid}
              horizontal
              inverted={!isNativeRTL()}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.popularList}
              renderItem={({ item }) => {
                const isCurrent = currentStation?.stationuuid === item.stationuuid;
                const isPlaying = isCurrent && playbackState === 'playing';
                const isLoading =
                  isCurrent && (playbackState === 'connecting' || playbackState === 'buffering');
                return (
                  <StationCard
                    station={item}
                    isCurrent={isCurrent}
                    isPlaying={isPlaying}
                    isLoading={isLoading}
                    isFavorite={Boolean(favoriteIds[item.stationuuid])}
                    onPress={() => handlePlayStation(item)}
                    onToggleFavorite={() => void toggleFavorite(item)}
                  />
                );
              }}
            />
          )}
        </View>
      </ScrollView>
    </CosmicBackground>
  );
}

const styles = StyleSheet.create({
  safeTop: {
    zIndex: 10,
  },
  header: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  headerBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(13, 23, 41, 0.84)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontFamily: FONTS.extraBold,
    fontSize: 20,
    color: COLORS.textPrimary,
    lineHeight: 28,
  },
  brandSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  searchSection: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    paddingBottom: SPACING.xs,
  },
  globeWrap: {
    width: '100%',
    position: 'relative',
  },
  globeControls: {
    position: 'absolute',
    right: SPACING.md,
    bottom: SPACING.sm,
    gap: SPACING.xs,
  },
  globePillBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(10, 21, 39, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countryPanelSection: {
    paddingHorizontal: SPACING.md,
    marginTop: 2,
  },
  popularSection: {
    marginTop: SPACING.md,
  },
  sectionHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xs,
  },
  sectionTitleRow: {
    alignItems: 'center',
    gap: 6,
  },
  sectionTitle: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  favShortcut: {
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 139, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.25)',
  },
  favShortcutText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.neonBlue,
  },
  popularList: {
    paddingHorizontal: SPACING.md,
    gap: 10,
  },
  popularLoading: {
    height: 118,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  popularLoadingText: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  popularErrorBox: {
    marginHorizontal: SPACING.md,
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xs,
  },
  popularErrorText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  pressed: {
    opacity: 0.78,
    transform: [{ scale: 0.95 }],
  },
});
