import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { StationArtwork } from '@/components/ui/StationArtwork';
import { getCountryByCode } from '@/features/countries/data/countries';
import { RadioStation } from '@/types/radio';
import {
  formatBitrate,
  formatStationGenre,
  formatStationLanguage,
} from '@/utils/persian';
import { rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

interface StationListItemProps {
  station: RadioStation;
  isCurrent: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isFavorite?: boolean;
  subtitleOverride?: string;
  showCountry?: boolean;
  showFavoriteButton?: boolean;
  onPress: () => void;
  onToggleFavorite?: () => void;
  onRemove?: () => void;
}

export const StationListItem: React.FC<StationListItemProps> = React.memo(
  function StationListItem({
    station,
    isCurrent,
    isPlaying,
    isLoading,
    isFavorite = false,
    subtitleOverride,
    showCountry = false,
    showFavoriteButton = true,
    onPress,
    onToggleFavorite,
    onRemove,
  }) {
    const country = getCountryByCode(station.countrycode);
    const genre = formatStationGenre(station.tags);
    const language = formatStationLanguage(station.language);
    const bitrate = formatBitrate(station.bitrate);

    const secondaryLine =
      subtitleOverride ??
      [
        showCountry && country ? `${country.flag} ${country.nameFa}` : null,
        genre,
        language || null,
      ]
        .filter(Boolean)
        .join(' • ');

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.row,
          { flexDirection: rtlRowDirection() },
          isCurrent && styles.activeRow,
          pressed && styles.pressed,
        ]}
      >
        <StationArtwork uri={station.favicon} name={station.name} size={48} borderRadius={12} />

        <View style={styles.content}>
          <Text
            style={[styles.name, isCurrent && styles.activeName, { textAlign: rtlTextAlign() }]}
            numberOfLines={1}
          >
            {station.name}
          </Text>

          <View style={[styles.metaRow, { flexDirection: rtlRowDirection() }]}>
            <Text style={[styles.subtitle, { textAlign: rtlTextAlign() }]} numberOfLines={1}>
              {secondaryLine}
            </Text>
            {bitrate ? (
              <View style={styles.bitrateBadge}>
                <Text style={styles.bitrateText}>{bitrate}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={[styles.actions, { flexDirection: rtlRowDirection() }]}>
          {onRemove ? (
            <Pressable
              onPress={onRemove}
              hitSlop={8}
              style={({ pressed }) => [styles.favBtn, pressed && styles.pressed]}
            >
              <Ionicons name="close-circle-outline" size={19} color={COLORS.textMuted} />
            </Pressable>
          ) : null}

          {showFavoriteButton && onToggleFavorite ? (
            <Pressable
              onPress={onToggleFavorite}
              hitSlop={8}
              style={({ pressed }) => [styles.favBtn, pressed && styles.pressed]}
            >
              <Ionicons
                name={isFavorite ? 'heart' : 'heart-outline'}
                size={19}
                color={isFavorite ? COLORS.heart : COLORS.textMuted}
              />
            </Pressable>
          ) : null}

          <View style={[styles.playCircle, isCurrent && styles.playCircleActive]}>
            {isLoading ? (
              <ActivityIndicator size="small" color={COLORS.neonBlue} style={{ transform: [{ scale: 0.78 }] }} />
            ) : (
              <Ionicons
                name={isCurrent && isPlaying ? 'pause' : 'play'}
                size={16}
                color={isCurrent ? COLORS.textPrimary : COLORS.neonBlue}
              />
            )}
          </View>
        </View>
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  row: {
    alignItems: 'center',
    gap: SPACING.sm,
    backgroundColor: COLORS.glass,
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    borderRadius: RADIUS.md,
    paddingHorizontal: SPACING.sm,
    paddingVertical: 10,
    marginBottom: 10,
  },
  activeRow: {
    borderColor: COLORS.borderActive,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
  },
  content: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontFamily: FONTS.bold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  activeName: {
    color: COLORS.neonBlue,
  },
  metaRow: {
    alignItems: 'center',
    gap: 6,
  },
  subtitle: {
    flexShrink: 1,
    fontFamily: FONTS.regular,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  bitrateBadge: {
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
    backgroundColor: 'rgba(37, 59, 89, 0.55)',
  },
  bitrateText: {
    fontFamily: FONTS.medium,
    fontSize: 10,
    color: COLORS.textSecondary,
  },
  actions: {
    alignItems: 'center',
    gap: 8,
  },
  favBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(19, 33, 58, 0.95)',
    borderWidth: 1,
    borderColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircleActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.neonBlue,
  },
  pressed: {
    opacity: 0.84,
    transform: [{ scale: 0.985 }],
  },
});
