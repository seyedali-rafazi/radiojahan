import React, { useCallback, useEffect, useState } from 'react';
import {
  FlatList,
  Image,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, getThemePalette, RADIUS, SHADOWS, SPACING } from '@/constants/theme';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { LiveBadge } from '@/components/ui/LiveBadge';
import { EmptyState } from '@/components/ui/StateViews';
import { StationArtwork } from '@/components/ui/StationArtwork';
import { StationListItem } from '@/components/ui/StationListItem';
import { getCountryByCode } from '@/features/countries/data/countries';
import { AudioWave } from '@/features/player/components/AudioWave';
import { PlaybackControls } from '@/features/player/components/PlaybackControls';
import { getPlaybackStatusText } from '@/features/player/utils/statusText';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import {
  formatBitrate,
  formatStationGenre,
  formatStationLanguage,
  toPersianDigits,
} from '@/utils/persian';
import { rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

 
const EARTH_HORIZON_IMAGE = require('../../assets/images/earth-horizon.jpg');
 

const SLEEP_PRESETS: (number | null)[] = [null, 15, 30, 45, 60];

function formatRemainingCountdown(endsAt: number | null, nowMs: number): string | null {
  if (!endsAt) return null;
  const remainingSec = Math.max(0, Math.ceil((endsAt - nowMs) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return toPersianDigits(`${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`);
}

export default function NowPlayingScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const [showTechInfo, setShowTechInfo] = useState(false);
  const [showQueueModal, setShowQueueModal] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const currentStation = usePlayerStore((s) => s.currentStation);
  const queue = usePlayerStore((s) => s.queue);
  const playbackState = usePlayerStore((s) => s.playbackState);
  const errorMessage = usePlayerStore((s) => s.errorMessage);
  const muted = usePlayerStore((s) => s.muted);
  const sleepTimerMinutes = usePlayerStore((s) => s.sleepTimerMinutes);
  const sleepTimerEndsAt = usePlayerStore((s) => s.sleepTimerEndsAt);
  const playStation = usePlayerStore((s) => s.playStation);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const stop = usePlayerStore((s) => s.stop);
  const reconnect = usePlayerStore((s) => s.reconnect);
  const playNext = usePlayerStore((s) => s.playNext);
  const playPrevious = usePlayerStore((s) => s.playPrevious);
  const setSleepTimer = usePlayerStore((s) => s.setSleepTimer);

  const favoriteIds = useAppStore((s) => s.favoriteIds);
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const themeVariant = useAppStore((s) => s.settings.themeVariant);
  const palette = getThemePalette(themeVariant);

  // Live 1-second tick for sleep timer countdown display
  useEffect(() => {
    if (!sleepTimerEndsAt) return;
    const interval = setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepTimerEndsAt]);

  const handleCycleSleepTimer = useCallback(() => {
    const idx = SLEEP_PRESETS.indexOf(sleepTimerMinutes);
    const next = SLEEP_PRESETS[(idx + 1) % SLEEP_PRESETS.length];
    setNowMs(Date.now());
    setSleepTimer(next);
  }, [setSleepTimer, sleepTimerMinutes]);

  const handleShare = useCallback(async () => {
    if (!currentStation) return;
    const country = getCountryByCode(currentStation.countrycode);
    const text = `${currentStation.name} (${country?.nameFa ?? currentStation.country})\n${FA.appName} — ${FA.appTagline}`;
    try {
      await Share.share({ message: text, title: FA.player.shareTitle });
    } catch {
      // User dismissed share sheet
    }
  }, [currentStation]);

  const handleOpenHomepage = useCallback(() => {
    const url = currentStation?.homepage?.trim();
    if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) return;
    Linking.openURL(url).catch(() => {});
  }, [currentStation?.homepage]);

  const handleOpenCountry = useCallback(() => {
    const code = currentStation?.countrycode?.trim().toUpperCase();
    if (!code || code.length !== 2) return;
    router.back();
    setTimeout(() => {
      router.push(`/country/${code}`);
    }, 150);
  }, [currentStation?.countrycode, router]);

  if (!currentStation) {
    return (
      <View style={[styles.root, { backgroundColor: palette.background }]}>
        <View style={[styles.topBar, { paddingTop: insets.top + SPACING.xs }]}>
          <Pressable onPress={() => router.back()} style={styles.topIconBtn}>
            <Ionicons name="chevron-down" size={24} color={COLORS.textPrimary} />
          </Pressable>
        </View>
        <EmptyState
          icon="radio-outline"
          title={FA.player.noStationTitle}
          subtitle={FA.player.noStationSubtitle}
          actionLabel={FA.favorites.exploreAction}
          onAction={() => router.replace('/explore')}
        />
      </View>
    );
  }

  const country = getCountryByCode(currentStation.countrycode);
  const genre = formatStationGenre(currentStation.tags);
  const language = formatStationLanguage(currentStation.language);
  const bitrate = formatBitrate(currentStation.bitrate);
  const isPlaying = playbackState === 'playing';
  const isError = playbackState === 'error';
  const isFavorite = Boolean(favoriteIds[currentStation.stationuuid]);
  const statusText = getPlaybackStatusText(playbackState, errorMessage);
  const artworkSize = Math.min(204, Math.max(156, Math.round(screenWidth * 0.48)));
  const remainingLabel = formatRemainingCountdown(sleepTimerEndsAt, nowMs);
  const hasValidHomepage = Boolean(
    currentStation.homepage &&
      (currentStation.homepage.startsWith('http://') ||
        currentStation.homepage.startsWith('https://'))
  );

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Subtle photorealistic Earth backdrop illuminated behind artwork */}
      <Image
        source={EARTH_HORIZON_IMAGE}
        style={styles.earthBackdrop}
        resizeMode="cover"
      />
      <LinearGradient
        colors={palette.playerOverlay}
        locations={[0, 0.34, 0.68, 1]}
        style={StyleSheet.absoluteFill}
      />

      {/* Top Action Bar */}
      <View
        style={[
          styles.topBar,
          { paddingTop: insets.top + SPACING.xs, flexDirection: rtlRowDirection() },
        ]}
      >
        <Pressable
          onPress={() => router.back()}
          hitSlop={10}
          style={({ pressed }) => [styles.topIconBtn, pressed && styles.pressed]}
        >
          <Ionicons name="chevron-down" size={24} color={COLORS.textPrimary} />
        </Pressable>

        <LiveBadge active={isPlaying && !muted} label={FA.player.liveIndicator} />

        <Pressable
          onPress={() => setShowTechInfo((v) => !v)}
          hitSlop={10}
          style={({ pressed }) => [
            styles.topIconBtn,
            showTechInfo && styles.topIconBtnActive,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="information-circle-outline" size={22} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.body,
          { paddingBottom: Math.max(insets.bottom + 24, 34) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Luminous Station Artwork */}
        <View style={styles.artworkSection}>
          <View
            style={[
              styles.artworkAura,
              {
                width: artworkSize + 24,
                height: artworkSize + 24,
                borderRadius: RADIUS.xl + 8,
              },
            ]}
          >
            <StationArtwork
              uri={currentStation.favicon}
              name={currentStation.name}
              size={artworkSize}
              borderRadius={RADIUS.xl}
            />
          </View>
        </View>

        {/* Station Title, Country, Genre */}
        <View style={styles.titleBlock}>
          <Text style={styles.stationName} numberOfLines={2}>
            {currentStation.name}
          </Text>
          <Pressable
            onPress={handleOpenCountry}
            disabled={!country}
            style={({ pressed }) => [pressed && country && styles.pressed]}
          >
            <Text style={styles.stationMeta} numberOfLines={1}>
              {[
                country ? `${country.flag} ${country.nameFa}` : currentStation.country,
                genre,
              ]
                .filter(Boolean)
                .join(' • ')}
            </Text>
          </Pressable>
        </View>

        {/* Decorative Ambient Live Wave */}
        <View style={styles.waveBlock}>
          <AudioWave active={isPlaying && !muted} height={54} />
        </View>

        {/* Live Connection Status + Stream Specs */}
        <View style={styles.statusBlock}>
          <View style={styles.statusPill}>
            <View
              style={[
                styles.statusDot,
                {
                  backgroundColor: isPlaying
                    ? muted
                      ? COLORS.warning
                      : COLORS.neonBlue
                    : isError
                      ? COLORS.warning
                      : COLORS.textMuted,
                },
              ]}
            />
            <Text style={[styles.statusLabel, isError && styles.errorLabel]} numberOfLines={2}>
              {muted && isPlaying ? `${statusText} (${FA.player.mute})` : statusText}
            </Text>
          </View>

          {isError ? (
            <Pressable onPress={() => void reconnect()} style={styles.reconnectBtn}>
              <Ionicons name="refresh" size={14} color={COLORS.textPrimary} />
              <Text style={styles.reconnectText}>{FA.player.reconnect}</Text>
            </Pressable>
          ) : null}

          <View style={styles.specsRow}>
            {currentStation.codec ? (
              <View style={styles.specBadge}>
                <Text style={styles.specText}>{currentStation.codec}</Text>
              </View>
            ) : null}
            {bitrate ? (
              <View style={styles.specBadge}>
                <Text style={styles.specText}>{bitrate}</Text>
              </View>
            ) : null}
            {language ? (
              <View style={styles.specBadge}>
                <Text style={styles.specText}>{language}</Text>
              </View>
            ) : null}
            {remainingLabel ? (
              <View style={[styles.specBadge, styles.specBadgeActive]}>
                <Text style={[styles.specText, { color: COLORS.neonBlue }]}>
                  {FA.player.sleepTimer}: {remainingLabel}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        {/* Expandable Stream Info Drawer */}
        {showTechInfo ? (
          <GlassPanel borderRadius={RADIUS.md} style={styles.techCard}>
            <Pressable
              onPress={handleOpenCountry}
              disabled={!country}
              style={[styles.techRow, { flexDirection: rtlRowDirection() }]}
            >
              <Text style={styles.techKey}>{FA.player.country}</Text>
              <Text style={[styles.techVal, country && styles.techLink]}>
                {country ? `${country.flag} ${country.nameFa}` : currentStation.country || '—'}
              </Text>
            </Pressable>
            <View style={[styles.techRow, { flexDirection: rtlRowDirection() }]}>
              <Text style={styles.techKey}>{FA.player.codec}</Text>
              <Text style={styles.techVal}>{currentStation.codec || 'STREAM'}</Text>
            </View>
            <View style={[styles.techRow, { flexDirection: rtlRowDirection() }]}>
              <Text style={styles.techKey}>{FA.player.bitrate}</Text>
              <Text style={styles.techVal}>{bitrate || 'خودکار'}</Text>
            </View>
            <View style={[styles.techRow, { flexDirection: rtlRowDirection() }]}>
              <Text style={styles.techKey}>{FA.player.language}</Text>
              <Text style={styles.techVal}>{language || FA.common.unknownLanguage}</Text>
            </View>
            {hasValidHomepage ? (
              <Pressable
                onPress={handleOpenHomepage}
                style={[styles.techRow, { flexDirection: rtlRowDirection() }]}
              >
                <Text style={styles.techKey}>{FA.player.homepage}</Text>
                <Text style={[styles.techVal, styles.techLink]}>{FA.player.openWebsite}</Text>
              </Pressable>
            ) : null}
          </GlassPanel>
        ) : null}

        {/* Transport & Action Controls */}
        <View style={styles.controlsSection}>
          <PlaybackControls
            playbackState={playbackState}
            canSkip={queue.length > 1}
            isFavorite={isFavorite}
            isMuted={muted}
            sleepTimerMinutes={sleepTimerMinutes}
            sleepTimerRemainingLabel={remainingLabel}
            onTogglePlayPause={() => void togglePlayPause()}
            onStop={stop}
            onNext={() => void playNext()}
            onPrevious={() => void playPrevious()}
            onToggleFavorite={() => void toggleFavorite(currentStation)}
            onToggleMute={toggleMute}
            onOpenQueue={() => setShowQueueModal(true)}
            onCycleSleepTimer={handleCycleSleepTimer}
            onShare={() => void handleShare()}
            onReconnect={() => void reconnect()}
          />
        </View>
      </ScrollView>

      {/* Queue Modal */}
      <Modal
        visible={showQueueModal}
        transparent
        animationType="slide"
        onRequestClose={() => setShowQueueModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.queueSheet,
              {
                backgroundColor: palette.background,
                paddingBottom: Math.max(insets.bottom + 16, 24),
              },
            ]}
          >
            <View style={[styles.queueHeader, { flexDirection: rtlRowDirection() }]}>
              <Text style={[styles.queueTitle, { textAlign: rtlTextAlign() }]}>
                {FA.player.queueTitle} ({toPersianDigits(queue.length)})
              </Text>
              <Pressable
                onPress={() => setShowQueueModal(false)}
                hitSlop={10}
                style={styles.topIconBtn}
              >
                <Ionicons name="close" size={20} color={COLORS.textPrimary} />
              </Pressable>
            </View>

            {queue.length === 0 ? (
              <EmptyState icon="list-outline" title={FA.player.queueEmpty} />
            ) : (
              <FlatList
                data={queue}
                keyExtractor={(item) => item.stationuuid}
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.queueList}
                renderItem={({ item }) => {
                  const itemIsCurrent = currentStation.stationuuid === item.stationuuid;
                  const itemIsPlaying = itemIsCurrent && playbackState === 'playing';
                  const itemIsLoading =
                    itemIsCurrent &&
                    (playbackState === 'connecting' || playbackState === 'buffering');
                  return (
                    <StationListItem
                      station={item}
                      isCurrent={itemIsCurrent}
                      isPlaying={itemIsPlaying}
                      isLoading={itemIsLoading}
                      isFavorite={Boolean(favoriteIds[item.stationuuid])}
                      showCountry
                      onPress={() => {
                        if (itemIsCurrent) {
                          void togglePlayPause();
                        } else {
                          void playStation(item, queue);
                        }
                        setShowQueueModal(false);
                      }}
                      onToggleFavorite={() => void toggleFavorite(item)}
                    />
                  );
                }}
              />
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  earthBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    width: '100%',
    height: '100%',
    opacity: 0.72,
  },
  topBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    zIndex: 5,
  },
  topIconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(13, 23, 41, 0.78)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topIconBtnActive: {
    borderColor: COLORS.borderActive,
    backgroundColor: 'rgba(22, 139, 255, 0.2)',
  },
  body: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.lg,
    paddingTop: SPACING.md,
    gap: SPACING.md,
  },
  artworkSection: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: SPACING.xs,
  },
  artworkAura: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.35)',
    ...SHADOWS.glowBlue,
  },
  titleBlock: {
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.sm,
  },
  stationName: {
    fontFamily: FONTS.extraBold,
    fontSize: 22,
    lineHeight: 32,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  stationMeta: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
    color: COLORS.textSecondary,
    textAlign: 'center',
  },
  waveBlock: {
    width: '100%',
    alignItems: 'center',
    paddingVertical: SPACING.xs,
  },
  statusBlock: {
    alignItems: 'center',
    gap: SPACING.xs,
    width: '100%',
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingHorizontal: SPACING.md,
    paddingVertical: 6,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(13, 23, 41, 0.85)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusLabel: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
    textAlign: 'center',
  },
  errorLabel: {
    color: '#FDE68A',
  },
  reconnectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: SPACING.md,
    paddingVertical: 7,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.primary,
    marginTop: 2,
  },
  reconnectText: {
    fontFamily: FONTS.bold,
    fontSize: 12,
    color: COLORS.textPrimary,
  },
  specsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  specBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(19, 33, 58, 0.82)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
  },
  specBadgeActive: {
    borderColor: COLORS.borderActive,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
  },
  specText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.textSecondary,
  },
  techCard: {
    width: '100%',
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  techRow: {
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 2,
  },
  techKey: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.textMuted,
  },
  techVal: {
    fontFamily: FONTS.semiBold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  techLink: {
    color: COLORS.neonBlue,
  },
  controlsSection: {
    width: '100%',
    paddingTop: SPACING.sm,
  },
  pressed: {
    opacity: 0.78,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    justifyContent: 'flex-end',
  },
  queueSheet: {
    maxHeight: '72%',
    borderTopLeftRadius: RADIUS.xl,
    borderTopRightRadius: RADIUS.xl,
    borderTopWidth: 1,
    borderColor: COLORS.border,
    paddingTop: SPACING.md,
  },
  queueHeader: {
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.md,
    paddingBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.borderSubtle,
  },
  queueTitle: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  queueList: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.sm,
  },
});
