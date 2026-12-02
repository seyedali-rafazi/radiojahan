import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SPACING } from '@/constants/theme';
import { StationArtwork } from '@/components/ui/StationArtwork';
import { getCountryByCode } from '@/features/countries/data/countries';
import { RadioStation } from '@/types/radio';
import { RTL_CONTAINER_STYLE } from '@/utils/rtl';

interface StationCardProps {
  station: RadioStation;
  isCurrent: boolean;
  isPlaying: boolean;
  isLoading: boolean;
  isFavorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
}

export const StationCard: React.FC<StationCardProps> = React.memo(function StationCard({
  station,
  isCurrent,
  isPlaying,
  isLoading,
  isFavorite,
  onPress,
  onToggleFavorite,
}) {
    const country = getCountryByCode(station.countrycode);

    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          isCurrent && styles.activeCard,
          pressed && styles.pressed,
        ]}
      >
        <View style={[styles.topRow, RTL_CONTAINER_STYLE]}>
          <Pressable onPress={onToggleFavorite} hitSlop={8} style={styles.heartBtn}>
            <Ionicons
              name={isFavorite ? 'heart' : 'heart-outline'}
              size={15}
              color={isFavorite ? COLORS.heart : COLORS.textMuted}
            />
          </Pressable>
          <View style={styles.playPill}>
            {isLoading ? (
              <ActivityIndicator size="small" color={COLORS.neonBlue} style={{ transform: [{ scale: 0.65 }] }} />
            ) : (
              <Ionicons
                name={isCurrent && isPlaying ? 'pause' : 'play'}
                size={12}
                color={isCurrent ? COLORS.neonBlue : COLORS.textPrimary}
              />
            )}
          </View>
        </View>

        <View style={styles.artWrap}>
          <StationArtwork uri={station.favicon} name={station.name} size={46} borderRadius={12} />
        </View>

        <Text style={styles.name} numberOfLines={1}>
          {station.name}
        </Text>
        <Text style={styles.meta} numberOfLines={1}>
          {country ? `${country.flag} ${country.nameFa}` : station.country || 'جهانی'}
        </Text>
      </Pressable>
    );
  }
);

const styles = StyleSheet.create({
  card: {
    width: 112,
    borderRadius: RADIUS.md,
    backgroundColor: 'rgba(13, 23, 41, 0.88)',
    borderWidth: 1,
    borderColor: COLORS.borderSubtle,
    paddingHorizontal: SPACING.xs,
    paddingVertical: 10,
    alignItems: 'center',
  },
  activeCard: {
    borderColor: COLORS.neonBlue,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
  },
  topRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  heartBtn: {
    padding: 2,
  },
  playPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(22, 139, 255, 0.22)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  artWrap: {
    marginBottom: 7,
  },
  name: {
    fontFamily: FONTS.semiBold,
    fontSize: 11.5,
    color: COLORS.textPrimary,
    textAlign: 'center',
    width: '100%',
  },
  meta: {
    fontFamily: FONTS.regular,
    fontSize: 10,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginTop: 2,
    width: '100%',
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});
