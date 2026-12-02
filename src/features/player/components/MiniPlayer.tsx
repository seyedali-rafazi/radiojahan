import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, LAYOUT, RADIUS, SPACING } from '@/constants/theme';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { StationArtwork } from '@/components/ui/StationArtwork';
import { getPlaybackStatusText } from '@/features/player/utils/statusText';
import { FA } from '@/localization/fa';
import { usePlayerStore } from '@/store/usePlayerStore';
import { rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

export const MiniPlayer: React.FC = () => {
  const router = useRouter();
  const currentStation = usePlayerStore((s) => s.currentStation);
  const playbackState = usePlayerStore((s) => s.playbackState);
  const errorMessage = usePlayerStore((s) => s.errorMessage);
  const muted = usePlayerStore((s) => s.muted);
  const togglePlayPause = usePlayerStore((s) => s.togglePlayPause);
  const reconnect = usePlayerStore((s) => s.reconnect);

  if (!currentStation) return null;

  const isPlaying = playbackState === 'playing';
  const isLoading = playbackState === 'connecting' || playbackState === 'buffering';
  const isError = playbackState === 'error';
  const baseStatusText = getPlaybackStatusText(playbackState, errorMessage);
  const statusText = isPlaying && muted ? `${baseStatusText} (${FA.player.mute})` : baseStatusText;

  return (
    <Animated.View
      entering={FadeInDown.duration(240)}
      exiting={FadeOutDown.duration(200)}
      style={styles.wrapper}
    >
      <GlassPanel highlighted={isPlaying} borderRadius={RADIUS.lg} style={styles.panel}>
        <Pressable
          onPress={() => router.push('/player')}
          style={[styles.inner, { flexDirection: rtlRowDirection() }]}
        >
          <StationArtwork
            uri={currentStation.favicon}
            name={currentStation.name}
            size={44}
            borderRadius={11}
          />

          <View style={styles.infoCol}>
            <Text style={[styles.name, { textAlign: rtlTextAlign() }]} numberOfLines={1}>
              {currentStation.name}
            </Text>
            <View style={[styles.statusRow, { flexDirection: rtlRowDirection() }]}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor: isPlaying
                      ? COLORS.neonBlue
                      : isError
                        ? COLORS.warning
                        : COLORS.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.statusText,
                  isError && styles.errorText,
                  { textAlign: rtlTextAlign() },
                ]}
                numberOfLines={1}
              >
                {statusText}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              if (isError) {
                void reconnect();
              } else {
                void togglePlayPause();
              }
            }}
            hitSlop={10}
            style={({ pressed }) => [styles.playBtn, pressed && styles.pressed]}
          >
            {isLoading ? (
              <ActivityIndicator size="small" color={COLORS.neonBlue} />
            ) : (
              <Ionicons
                name={isError ? 'refresh' : isPlaying ? 'pause' : 'play'}
                size={18}
                color={COLORS.textPrimary}
              />
            )}
          </Pressable>
        </Pressable>
      </GlassPanel>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    paddingHorizontal: SPACING.md,
    marginBottom: SPACING.xs,
  },
  panel: {
    height: LAYOUT.miniPlayerHeight,
    justifyContent: 'center',
  },
  inner: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: SPACING.sm,
    gap: SPACING.sm,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  name: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  statusRow: {
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    flex: 1,
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.neonBlue,
  },
  errorText: {
    color: COLORS.warning,
  },
  playBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary,
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.94 }],
  },
});
