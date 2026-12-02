import React, { useCallback, useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, LAYOUT, RADIUS, SPACING } from '@/constants/theme';
import { AppHeader } from '@/components/layout/AppHeader';
import { CosmicBackground } from '@/components/ui/CosmicBackground';
import { CountrySearchBar } from '@/components/ui/CountrySearchBar';
import { EmptyState, OfflineBanner } from '@/components/ui/StateViews';
import { StationListItem } from '@/components/ui/StationListItem';
import { getCountryByCode } from '@/features/countries/data/countries';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { FavoriteStation } from '@/types/radio';
import { toPersianDigits } from '@/utils/persian';

export default function FavoritesScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');

  const favorites = useAppStore((s) => s.favorites);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const isOffline = useAppStore((s) => s.isOffline);

  const currentStation = usePlayerStore((s) => s.currentStation);
  const playbackState = usePlayerStore((s) => s.playbackState);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);

  const filteredFavorites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return favorites;
    return favorites.filter((st) => {
      const country = getCountryByCode(st.countrycode);
      return (
        st.name.toLowerCase().includes(q) ||
        st.tags.toLowerCase().includes(q) ||
        (country?.nameFa.includes(q) ?? false) ||
        (country?.nameEn.toLowerCase().includes(q) ?? false)
      );
    });
  }, [favorites, searchQuery]);

  const bottomPadding =
    LAYOUT.bottomNavHeight +
    Math.max(insets.bottom, 10) +
    (currentStation ? LAYOUT.miniPlayerHeight + SPACING.md : SPACING.md);

  const handlePressStation = useCallback(
    (station: FavoriteStation) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (currentStation?.stationuuid === station.stationuuid) {
        void togglePlayPause();
      } else {
        void playStation(station, filteredFavorites);
      }
    },
    [currentStation?.stationuuid, filteredFavorites, playStation, togglePlayPause]
  );

  const handleRemoveFavorite = useCallback(
    (station: FavoriteStation) => {
      Haptics.selectionAsync().catch(() => {});
      void toggleFavorite(station);
    },
    [toggleFavorite]
  );

  return (
    <CosmicBackground>
      <View style={{ paddingTop: insets.top }}>
        {isOffline ? <OfflineBanner /> : null}
        <AppHeader
          title={FA.favorites.title}
          startSlot={
            <View style={styles.countPill}>
              <Ionicons name="heart" size={14} color={COLORS.neonBlue} />
              <Text style={styles.countText}>{toPersianDigits(favorites.length)}</Text>
            </View>
          }
        />
        {favorites.length > 0 ? (
          <View style={styles.searchWrap}>
            <CountrySearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              onClear={() => setSearchQuery('')}
              placeholder={FA.favorites.searchPlaceholder}
            />
          </View>
        ) : null}
      </View>

      {favorites.length === 0 ? (
        <View style={[styles.emptyWrap, { paddingBottom: bottomPadding }]}>
          <EmptyState
            icon="heart-outline"
            title={FA.favorites.emptyTitle}
            subtitle={FA.favorites.emptySubtitle}
            actionLabel={FA.favorites.exploreAction}
            onAction={() => router.navigate('/explore')}
          />
        </View>
      ) : (
        <FlatList
          data={filteredFavorites}
          keyExtractor={(item) => item.stationuuid}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding + 12 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title={FA.favorites.searchEmptyTitle}
              subtitle={FA.favorites.searchEmptySubtitle}
              actionLabel={FA.common.all}
              onAction={() => setSearchQuery('')}
            />
          }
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
                isFavorite
                showCountry
                onPress={() => handlePressStation(item)}
                onToggleFavorite={() => handleRemoveFavorite(item)}
              />
            );
          }}
        />
      )}
    </CosmicBackground>
  );
}

const styles = StyleSheet.create({
  countPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.35)',
  },
  countText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.neonBlue,
  },
  searchWrap: {
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.xs,
  },
  emptyWrap: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
    flexGrow: 1,
  },
});
