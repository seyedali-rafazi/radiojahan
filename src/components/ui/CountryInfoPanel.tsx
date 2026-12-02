import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, RADIUS, SHADOWS, SPACING } from '@/constants/theme';
import { CountryFlag } from '@/components/ui/CountryFlag';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { getCountryByCode } from '@/features/countries/data/countries';
import { FA } from '@/localization/fa';
import { formatPersianNumber } from '@/utils/persian';
import { RTL_CONTAINER_STYLE, rtlForwardIcon, rtlTextStyle } from '@/utils/rtl';

interface CountryInfoPanelProps {
  countryCode: string;
  stationCount?: number;
  isLoadingCount?: boolean;
  isCountError?: boolean;
  onRetryCount?: () => void;
  onViewStations: () => void;
}

export const CountryInfoPanel: React.FC<CountryInfoPanelProps> = ({
  countryCode,
  stationCount,
  isLoadingCount = false,
  isCountError = false,
  onRetryCount,
  onViewStations,
}) => {
  const country = getCountryByCode(countryCode);
  const nameFa = country?.nameFa ?? countryCode;

  return (
    <Animated.View entering={FadeInDown.duration(260)} key={countryCode} style={RTL_CONTAINER_STYLE}>
      <GlassPanel highlighted borderRadius={RADIUS.lg} style={styles.panel}>
        {/* Top info row: Flag on right, country name & station count in middle, region pill on left */}
        <View style={styles.topRow}>
          <CountryFlag code={countryCode} size="lg" />

          <View style={styles.infoCol}>
            <Text style={[styles.countryName, rtlTextStyle()]} numberOfLines={1}>
              {nameFa}
            </Text>

            <View style={styles.countRow}>
              <Ionicons name="radio" size={13} color={COLORS.neonBlue} />
              {isLoadingCount ? (
                <ActivityIndicator
                  size="small"
                  color={COLORS.neonBlue}
                  style={styles.spinner}
                />
              ) : typeof stationCount === 'number' ? (
                <Text style={[styles.countText, rtlTextStyle()]} numberOfLines={1}>
                  {`${formatPersianNumber(stationCount)} ${FA.common.stationsUnit}`}
                </Text>
              ) : isCountError && onRetryCount ? (
                <Pressable onPress={onRetryCount} hitSlop={6} style={styles.countPress}>
                  <Text style={[styles.countText, styles.countErrorText, rtlTextStyle()]} numberOfLines={1}>
                    {FA.common.stationCountError}
                  </Text>
                </Pressable>
              ) : (
                <Text style={[styles.countText, rtlTextStyle()]} numberOfLines={1}>
                  {FA.common.stationCountLoading}
                </Text>
              )}
            </View>
          </View>

          {country?.regionFa ? (
            <View style={styles.regionBadge}>
              <Text style={styles.regionText} numberOfLines={1}>
                {country.regionFa}
              </Text>
            </View>
          ) : null}
        </View>

        {/* Full-width RTL CTA button below — zero crowding or overlap on any screen size */}
        <Pressable
          onPress={onViewStations}
          style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
        >
          <LinearGradient
            colors={[COLORS.neonBlue, COLORS.primary]}
            start={{ x: 1, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={styles.ctaBtn}
          >
            <Ionicons name="radio-outline" size={16} color={COLORS.textPrimary} />
            <Text style={styles.ctaText}>{FA.explore.viewStations}</Text>
            <Ionicons name={rtlForwardIcon()} size={16} color={COLORS.textPrimary} />
          </LinearGradient>
        </Pressable>
      </GlassPanel>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 2,
    gap: SPACING.sm,
    direction: 'rtl',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  infoCol: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  countryName: {
    fontFamily: FONTS.bold,
    fontSize: 16.5,
    color: COLORS.textPrimary,
  },
  countRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  countPress: {
    flexShrink: 1,
  },
  spinner: {
    transform: [{ scale: 0.72 }],
  },
  countText: {
    flexShrink: 1,
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  countErrorText: {
    color: COLORS.warning,
  },
  regionBadge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.28)',
    maxWidth: 96,
  },
  regionText: {
    fontFamily: FONTS.medium,
    fontSize: 11,
    color: COLORS.neonBlue,
    textAlign: 'center',
  },
  ctaWrap: {
    width: '100%',
    borderRadius: RADIUS.pill,
    ...SHADOWS.glowBlue,
  },
  ctaBtn: {
    flexDirection: 'row',
    width: '100%',
    paddingHorizontal: SPACING.md,
    paddingVertical: 11,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
  },
  ctaText: {
    fontFamily: FONTS.bold,
    fontSize: 13.5,
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.98 }],
  },
});
