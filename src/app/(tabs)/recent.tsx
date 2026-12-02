import React, { useCallback, useMemo, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, LAYOUT, SPACING } from '@/constants/theme';
import { AppHeader } from '@/components/layout/AppHeader';
import { CosmicBackground } from '@/components/ui/CosmicBackground';
import { CountrySearchBar } from '@/components/ui/CountrySearchBar';
import { EmptyState, OfflineBanner } from '@/components/ui/StateViews';
import { StationListItem } from '@/components/ui/StationListItem';
import { getCountryByCode } from '@/features/countries/data/countries';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { RecentStation } from '@/types/radio';
import { formatJalaliDateTime } from '@/utils/persian';

export default function RecentScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [searchQuery, setSearchQuery] = useState('');

  const recentStations = useAppStore((s) => s.recentStations);
  const favoriteIds = useAppStore((s) => s.favoriteIds);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const removeRecentStation = useAppStore((s) => s.removeRecentStation);
  const clearRecentHistory = useAppStore((s) => s.clearRecentHistory);
  const isOffline = useAppStore((s) => s.isOffline);

  const currentStation = usePlayerStore((s) => s.currentStation);
  const playbackState = usePlayerStore((s) => s.playbackState);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);

  const filteredRecent = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return recentStations;
    return recentStations.filter((st) => {
      const country = getCountryByCode(st.countrycode);
      return (
        st.name.toLowerCase().includes(q) ||
        st.tags.toLowerCase().includes(q) ||
        (country?.nameFa.includes(q) ?? false) ||
        (country?.nameEn.toLowerCase().includes(q) ?? false)
      );
    });
  }, [recentStations, searchQuery]);

  const bottomPadding =
    LAYOUT.bottomNavHeight +
    Math.max(insets.bottom, 10) +
    (currentStation ? LAYOUT.miniPlayerHeight + SPACING.md : SPACING.md);

  const handleConfirmClear = useCallback(() => {
    if (recentStations.length === 0) return;
    Alert.alert(FA.recent.clearConfirmTitle, FA.recent.clearConfirmMessage, [
      { text: FA.common.cancel, style: 'cancel' },
      {
        text: FA.common.clear,
        style: 'destructive',
        onPress: () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          void clearRecentHistory();
        },
      },
    ]);
  }, [clearRecentHistory, recentStations.length]);

  const handlePlay = useCallback(
    (station: RecentStation) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      if (currentStation?.stationuuid === station.stationuuid) {
        void togglePlayPause();
      } else {
        void playStation(station, filteredRecent);
      }
    },
    [currentStation?.stationuuid, filteredRecent, playStation, togglePlayPause]
  );

  const handleRemoveOne = useCallback(
    (stationuuid: string) => {
      Haptics.selectionAsync().catch(() => {});
      void removeRecentStation(stationuuid);
    },
    [removeRecentStation]
  );

  return (
    <CosmicBackground>
      <View style={{ paddingTop: insets.top }}>
        {isOffline ? <OfflineBanner /> : null}
        <AppHeader
          title={FA.recent.title}
          startSlot={
            <View style={styles.iconCircle}>
              <Ionicons name="time-outline" size={19} color={COLORS.neonBlue} />
            </View>
          }
          endSlot={
            recentStations.length > 0 ? (
              <Pressable
                onPress={handleConfirmClear}
                hitSlop={8}
                style={({ pressed }) => [styles.clearBtn, pressed && styles.pressed]}
                accessibilityLabel={FA.recent.clearAll}
              >
                <Ionicons name="trash-outline" size={18} color={COLORS.danger} />
              </Pressable>
            ) : null
          }
        />
        {recentStations.length > 0 ? (
          <View style={styles.searchWrap}>
            <CountrySearchBar
              value={searchQuery}
              onChangeText={setSearchQuery}
              onClear={() => setSearchQuery('')}
              placeholder={FA.recent.searchPlaceholder}
            />
          </View>
        ) : null}
      </View>

      {recentStations.length === 0 ? (
        <View style={[styles.emptyWrap, { paddingBottom: bottomPadding }]}>
          <EmptyState
            icon="time-outline"
            title={FA.recent.emptyTitle}
            subtitle={FA.recent.emptySubtitle}
            actionLabel={FA.favorites.exploreAction}
            onAction={() => router.navigate('/explore')}
          />
        </View>
      ) : (
        <FlatList
          data={filteredRecent}
          keyExtractor={(item) => item.stationuuid}
          contentContainerStyle={[styles.listContent, { paddingBottom: bottomPadding + 12 }]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          ListEmptyComponent={
            <EmptyState
              icon="search-outline"
              title={FA.recent.searchEmptyTitle}
              subtitle={FA.recent.searchEmptySubtitle}
              actionLabel={FA.common.all}
              onAction={() => setSearchQuery('')}
            />
          }
          renderItem={({ item }) => {
            const isCurrent = currentStation?.stationuuid === item.stationuuid;
            const isPlaying = isCurrent && playbackState === 'playing';
            const isLoading =
              isCurrent && (playbackState === 'connecting' || playbackState === 'buffering');
            const country = getCountryByCode(item.countrycode);
            const subtitle = [
              country ? `${country.flag} ${country.nameFa}` : item.country || null,
              formatJalaliDateTime(item.lastPlayedAt),
            ]
              .filter(Boolean)
              .join(' • ');

            return (
              <StationListItem
                station={item}
                isCurrent={isCurrent}
                isPlaying={isPlaying}
                isLoading={isLoading}
                isFavorite={Boolean(favoriteIds[item.stationuuid])}
                subtitleOverride={subtitle}
                onPress={() => handlePlay(item)}
                onToggleFavorite={() => void toggleFavorite(item)}
                onRemove={() => handleRemoveOne(item.stationuuid)}
              />
            );
          }}
        />
      )}
    </CosmicBackground>
  );
}

const styles = StyleSheet.create({
  iconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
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
  pressed: {
    opacity: 0.78,
  },
});
