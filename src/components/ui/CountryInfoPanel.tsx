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
import { rtlForwardIcon, rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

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
    <Animated.View entering={FadeInDown.duration(260)} key={countryCode}>
      <GlassPanel highlighted borderRadius={RADIUS.lg} style={styles.panel}>
        <View style={[styles.row, { flexDirection: rtlRowDirection() }]}>
          <CountryFlag code={countryCode} size="lg" />

          <View style={styles.infoCol}>
            <Text style={[styles.countryName, { textAlign: rtlTextAlign() }]} numberOfLines={1}>
              {nameFa}
            </Text>
            <View style={[styles.countRow, { flexDirection: rtlRowDirection() }]}>
              <Ionicons name="radio" size={12} color={COLORS.neonBlue} />
              {isLoadingCount ? (
                <ActivityIndicator size="small" color={COLORS.neonBlue} style={{ transform: [{ scale: 0.7 }] }} />
              ) : typeof stationCount === 'number' ? (
                <Text style={styles.countText}>
                  {`${formatPersianNumber(stationCount)} ${FA.common.stationsUnit}`}
                </Text>
              ) : isCountError && onRetryCount ? (
                <Pressable onPress={onRetryCount} hitSlop={6}>
                  <Text style={[styles.countText, styles.countErrorText]}>
                    {FA.common.stationCountError}
                  </Text>
                </Pressable>
              ) : (
                <Text style={styles.countText}>{FA.common.stationCountLoading}</Text>
              )}
            </View>
          </View>

          <Pressable
            onPress={onViewStations}
            style={({ pressed }) => [styles.ctaWrap, pressed && styles.pressed]}
          >
            <LinearGradient
              colors={[COLORS.neonBlue, COLORS.primary]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[styles.ctaBtn, { flexDirection: rtlRowDirection() }]}
            >
              <Text style={styles.ctaText}>{FA.explore.viewStations}</Text>
              <Ionicons name={rtlForwardIcon()} size={15} color={COLORS.textPrimary} />
            </LinearGradient>
          </Pressable>
        </View>
      </GlassPanel>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  panel: {
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
  },
  row: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  infoCol: {
    flex: 1,
    gap: 2,
  },
  countryName: {
    fontFamily: FONTS.bold,
    fontSize: 16,
    color: COLORS.textPrimary,
  },
  countRow: {
    alignItems: 'center',
    gap: 5,
  },
  countText: {
    fontFamily: FONTS.medium,
    fontSize: 12,
    color: COLORS.textSecondary,
  },
  countErrorText: {
    color: COLORS.warning,
  },
  ctaWrap: {
    borderRadius: RADIUS.pill,
    ...SHADOWS.glowBlue,
  },
  ctaBtn: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: RADIUS.pill,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  ctaText: {
    fontFamily: FONTS.bold,
    fontSize: 12.5,
    color: COLORS.textPrimary,
  },
  pressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
});
