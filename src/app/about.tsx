import React from 'react';
import {
  Alert,
  Image,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { COLORS, FONTS, getThemePalette, RADIUS, SHADOWS, SPACING } from '@/constants/theme';
import { AppHeader } from '@/components/layout/AppHeader';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { RadioTowerLogo } from '@/components/ui/RadioTowerLogo';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { toPersianDigits } from '@/utils/persian';
import { rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

 
const EARTH_HORIZON_IMAGE = require('../../assets/images/earth-horizon.jpg');
 

export default function AboutScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const version = Constants.expoConfig?.version ?? '1.0.0';
  const themeVariant = useAppStore((s) => s.settings.themeVariant);
  const palette = getThemePalette(themeVariant);

  const handleContact = () => {
    const mailto = `mailto:${FA.about.contactEmail}?subject=${encodeURIComponent(FA.appName)}`;
    Linking.openURL(mailto).catch(() => {
      Alert.alert(FA.about.contactLabel, FA.about.contactEmail);
    });
  };

  return (
    <View style={[styles.root, { backgroundColor: palette.background }]}>
      {/* Realistic Earth horizon curving along the bottom edge */}
      <Image
        source={EARTH_HORIZON_IMAGE}
        style={styles.earthHorizon}
        resizeMode="cover"
      />
      <LinearGradient
        colors={[
          palette.background,
          palette.playerOverlay[0],
          palette.playerOverlay[1],
          'rgba(5, 9, 20, 0.25)',
        ]}
        locations={[0, 0.45, 0.78, 1]}
        style={StyleSheet.absoluteFill}
      />

      <View style={{ paddingTop: insets.top }}>
        <AppHeader title={FA.about.title} showBack onBack={() => router.back()} />
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: Math.max(insets.bottom + 42, 64) },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* App Emblem matching About Screen reference */}
        <View style={styles.brandSection}>
          <View style={styles.appIconFrame}>
            <RadioTowerLogo size={72} />
          </View>
          <Text style={styles.appName}>{FA.appName}</Text>
          <Text style={styles.tagline}>{FA.appTagline}</Text>
          <View style={styles.versionBadge}>
            <Text style={styles.versionText}>
              {FA.versionLabel} {toPersianDigits(version)}
            </Text>
          </View>
        </View>

        <GlassPanel borderRadius={RADIUS.lg} style={styles.card}>
          <Text style={[styles.description, { textAlign: rtlTextAlign() }]}>
            {FA.about.description}
          </Text>

          <View style={styles.divider} />

          <View style={[styles.infoRow, { flexDirection: rtlRowDirection() }]}>
            <View style={styles.infoIcon}>
              <Ionicons name="code-working-outline" size={18} color={COLORS.neonBlue} />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={[styles.infoLabel, { textAlign: rtlTextAlign() }]}>
                {FA.about.developerLabel}
              </Text>
              <Text style={[styles.infoVal, { textAlign: rtlTextAlign() }]}>
                {FA.about.developerValue}
              </Text>
            </View>
          </View>

          <View style={[styles.infoRow, { flexDirection: rtlRowDirection() }]}>
            <View style={styles.infoIcon}>
              <Ionicons name="earth-outline" size={18} color={COLORS.neonBlue} />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={[styles.infoLabel, { textAlign: rtlTextAlign() }]}>
                {FA.about.dataSourceLabel}
              </Text>
              <Text style={[styles.infoVal, { textAlign: rtlTextAlign() }]}>
                {FA.about.dataSourceValue}
              </Text>
            </View>
          </View>

          <Pressable
            onPress={handleContact}
            style={({ pressed }) => [
              styles.infoRow,
              { flexDirection: rtlRowDirection() },
              pressed && styles.pressed,
            ]}
          >
            <View style={styles.infoIcon}>
              <Ionicons name="mail-outline" size={18} color={COLORS.neonBlue} />
            </View>
            <View style={styles.infoTextCol}>
              <Text style={[styles.infoLabel, { textAlign: rtlTextAlign() }]}>
                {FA.about.contactLabel}
              </Text>
              <Text style={[styles.infoValLink, { textAlign: rtlTextAlign() }]}>
                {FA.about.contactEmail}
              </Text>
            </View>
          </Pressable>
        </GlassPanel>

        <Text style={styles.privacyNote}>{FA.about.privacyNote}</Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  earthHorizon: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: -40,
    height: '62%',
    width: '100%',
    opacity: 0.85,
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.lg,
    alignItems: 'center',
    gap: SPACING.lg,
  },
  brandSection: {
    alignItems: 'center',
    gap: 6,
  },
  appIconFrame: {
    width: 108,
    height: 108,
    borderRadius: 26,
    backgroundColor: COLORS.surface,
    borderWidth: 1,
    borderColor: COLORS.borderActive,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: SPACING.xs,
    ...SHADOWS.glowBlue,
  },
  appName: {
    fontFamily: FONTS.extraBold,
    fontSize: 28,
    color: COLORS.textPrimary,
  },
  tagline: {
    fontFamily: FONTS.medium,
    fontSize: 13.5,
    color: COLORS.textSecondary,
  },
  versionBadge: {
    marginTop: 4,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: RADIUS.pill,
    backgroundColor: 'rgba(22, 139, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.38)',
  },
  versionText: {
    fontFamily: FONTS.semiBold,
    fontSize: 12,
    color: COLORS.neonBlue,
  },
  card: {
    width: '100%',
    padding: SPACING.md,
    gap: SPACING.md,
  },
  description: {
    fontFamily: FONTS.regular,
    fontSize: 13.5,
    lineHeight: 23,
    color: COLORS.textPrimary,
  },
  divider: {
    height: 1,
    backgroundColor: COLORS.borderSubtle,
  },
  infoRow: {
    alignItems: 'center',
    gap: SPACING.sm,
  },
  infoIcon: {
    width: 36,
    height: 36,
    borderRadius: 11,
    backgroundColor: 'rgba(22, 139, 255, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoTextCol: {
    flex: 1,
    gap: 2,
  },
  infoLabel: {
    fontFamily: FONTS.medium,
    fontSize: 11.5,
    color: COLORS.textMuted,
  },
  infoVal: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.textPrimary,
  },
  infoValLink: {
    fontFamily: FONTS.semiBold,
    fontSize: 13,
    color: COLORS.neonBlue,
  },
  privacyNote: {
    fontFamily: FONTS.regular,
    fontSize: 12,
    lineHeight: 20,
    color: COLORS.textSecondary,
    textAlign: 'center',
    paddingHorizontal: SPACING.lg,
  },
  pressed: {
    opacity: 0.78,
  },
});
