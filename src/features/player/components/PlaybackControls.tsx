import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '@/constants/theme';
import { PlaybackState } from '@/types/radio';
import { toPersianDigits } from '@/utils/persian';

interface PlaybackControlsProps {
  playbackState: PlaybackState;
  canSkip: boolean;
  isFavorite: boolean;
  isMuted: boolean;
  sleepTimerMinutes: number | null;
  sleepTimerRemainingLabel?: string | null;
  onTogglePlayPause: () => void;
  onStop: () => void;
  onNext: () => void;
  onPrevious: () => void;
  onToggleFavorite: () => void;
  onToggleMute: () => void;
  onOpenQueue: () => void;
  onCycleSleepTimer: () => void;
  onShare: () => void;
  onReconnect: () => void;
}

export const PlaybackControls: React.FC<PlaybackControlsProps> = ({
  playbackState,
  canSkip,
  isFavorite,
  isMuted,
  sleepTimerMinutes,
  sleepTimerRemainingLabel,
  onTogglePlayPause,
  onStop,
  onNext,
  onPrevious,
  onToggleFavorite,
  onToggleMute,
  onOpenQueue,
  onCycleSleepTimer,
  onShare,
  onReconnect,
}) => {
  const isPlaying = playbackState === 'playing';
  const isLoading = playbackState === 'connecting' || playbackState === 'buffering';
  const isError = playbackState === 'error';

  const triggerHaptic = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
  };

  return (
    <View style={styles.wrapper}>
      {/* Primary transport controls — intentionally LTR media transport order */}
      <View style={styles.primaryRow}>
        <Pressable
          onPress={() => {
            triggerHaptic();
            onPrevious();
          }}
          disabled={!canSkip}
          style={({ pressed }) => [
            styles.skipBtn,
            !canSkip && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="play-skip-back" size={24} color={COLORS.textPrimary} />
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            if (isError) {
              onReconnect();
            } else {
              onTogglePlayPause();
            }
          }}
          style={({ pressed }) => [styles.playBtnOuter, pressed && styles.pressed]}
        >
          <LinearGradient
            colors={[COLORS.neonBlue, COLORS.primary, '#0B5ED7']}
            start={{ x: 0.2, y: 0 }}
            end={{ x: 0.85, y: 1 }}
            style={styles.playBtn}
          >
            {isLoading ? (
              <ActivityIndicator size="large" color={COLORS.textPrimary} />
            ) : (
              <Ionicons
                name={isError ? 'refresh' : isPlaying ? 'pause' : 'play'}
                size={34}
                color={COLORS.textPrimary}
                style={!isPlaying && !isError ? { marginLeft: 3 } : undefined}
              />
            )}
          </LinearGradient>
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            onNext();
          }}
          disabled={!canSkip}
          style={({ pressed }) => [
            styles.skipBtn,
            !canSkip && styles.disabled,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons name="play-skip-forward" size={24} color={COLORS.textPrimary} />
        </Pressable>
      </View>

      {/* Secondary action row */}
      <View style={styles.secondaryRow}>
        <Pressable
          onPress={() => {
            triggerHaptic();
            onToggleFavorite();
          }}
          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
        >
          <Ionicons
            name={isFavorite ? 'heart' : 'heart-outline'}
            size={21}
            color={isFavorite ? COLORS.heart : COLORS.textSecondary}
          />
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            onToggleMute();
          }}
          style={({ pressed }) => [
            styles.actionBtn,
            isMuted && styles.actionBtnActive,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name={isMuted ? 'volume-mute' : 'volume-high-outline'}
            size={21}
            color={isMuted ? COLORS.warning : COLORS.textSecondary}
          />
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            onStop();
          }}
          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
        >
          <Ionicons name="stop-circle-outline" size={22} color={COLORS.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            onCycleSleepTimer();
          }}
          style={({ pressed }) => [
            styles.actionBtn,
            sleepTimerMinutes ? styles.actionBtnActive : null,
            pressed && styles.pressed,
          ]}
        >
          <Ionicons
            name="timer-outline"
            size={20}
            color={sleepTimerMinutes ? COLORS.neonBlue : COLORS.textSecondary}
          />
          {sleepTimerMinutes ? (
            <Text style={styles.timerBadge}>
              {sleepTimerRemainingLabel ?? toPersianDigits(sleepTimerMinutes)}
            </Text>
          ) : null}
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            onOpenQueue();
          }}
          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
        >
          <Ionicons name="list-outline" size={21} color={COLORS.textSecondary} />
        </Pressable>

        <Pressable
          onPress={() => {
            triggerHaptic();
            onShare();
          }}
          style={({ pressed }) => [styles.actionBtn, pressed && styles.pressed]}
        >
          <Ionicons name="share-social-outline" size={20} color={COLORS.textSecondary} />
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    gap: SPACING.lg,
    width: '100%',
  },
  primaryRow: {
    flexDirection: 'row',
    direction: 'ltr',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 34,
  },
  skipBtn: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: 'rgba(15, 30, 52, 0.72)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtnOuter: {
    width: 78,
    height: 78,
    borderRadius: 39,
    padding: 3,
    backgroundColor: 'rgba(39, 200, 255, 0.22)',
    ...SHADOWS.glowBlue,
  },
  playBtn: {
    flex: 1,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  actionBtn: {
    minWidth: 44,
    height: 44,
    paddingHorizontal: 10,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(13, 23, 41, 0.75)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  actionBtnActive: {
    borderColor: COLORS.borderActive,
    backgroundColor: 'rgba(22, 139, 255, 0.16)',
  },
  timerBadge: {
    fontFamily: FONTS.bold,
    fontSize: 11,
    color: COLORS.neonBlue,
  },
  disabled: {
    opacity: 0.35,
  },
  pressed: {
    opacity: 0.8,
    transform: [{ scale: 0.94 }],
  },
});
