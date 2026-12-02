import React, { useCallback } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Constants from 'expo-constants';
import { queryClient } from '@/app/_layout';
import { COLORS, FONTS, LAYOUT, RADIUS, SPACING } from '@/constants/theme';
import { AppHeader } from '@/components/layout/AppHeader';
import { CosmicBackground } from '@/components/ui/CosmicBackground';
import { GlassPanel } from '@/components/ui/GlassPanel';
import { OfflineBanner } from '@/components/ui/StateViews';
import { FA } from '@/localization/fa';
import { useAppStore } from '@/store/useAppStore';
import { usePlayerStore } from '@/store/usePlayerStore';
import { AudioQualityPreference } from '@/types/radio';
import { formatPersianNumber, toPersianDigits } from '@/utils/persian';
import { rtlForwardIcon, rtlRowDirection, rtlTextAlign } from '@/utils/rtl';

interface SettingRowProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  subtitle?: string;
  valueText?: string;
  showChevron?: boolean;
  rightControl?: React.ReactNode;
  onPress?: () => void;
  isLast?: boolean;
}

const SettingRow: React.FC<SettingRowProps> = ({
  icon,
  title,
  subtitle,
  valueText,
  showChevron = false,
  rightControl,
  onPress,
  isLast = false,
}) => {
  const inner = (
    <View
      style={[
        styles.row,
        { flexDirection: rtlRowDirection() },
        !isLast && styles.rowBorder,
      ]}
    >
      <View style={styles.rowIconBox}>
        <Ionicons name={icon} size={19} color={COLORS.neonBlue} />
      </View>

      <View style={styles.rowTextCol}>
        <Text style={[styles.rowTitle, { textAlign: rtlTextAlign() }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.rowSubtitle, { textAlign: rtlTextAlign() }]}>{subtitle}</Text>
        ) : null}
      </View>

      <View style={[styles.rowEnd, { flexDirection: rtlRowDirection() }]}>
        {valueText ? <Text style={styles.rowValue}>{valueText}</Text> : null}
        {rightControl ?? null}
        {showChevron ? (
          <Ionicons name={rtlForwardIcon()} size={17} color={COLORS.textMuted} />
        ) : null}
      </View>
    </View>
  );

  if (!onPress) return inner;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [pressed && styles.pressed]}>
      {inner}
    </Pressable>
  );
};

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const settings = useAppStore((s) => s.settings);
  const updateSettings = useAppStore((s) => s.updateSettings);
  const cachedStationCount = useAppStore((s) => s.cachedStationCount);
  const refreshCacheStats = useAppStore((s) => s.refreshCacheStats);
  const clearCache = useAppStore((s) => s.clearCache);
  const isOffline = useAppStore((s) => s.isOffline);
  const currentStation = usePlayerStore((s) => s.currentStation);

  const appVersion = Constants.expoConfig?.version ?? '1.0.0';

  useFocusEffect(
    useCallback(() => {
      void refreshCacheStats();
    }, [refreshCacheStats])
  );

  const bottomPadding =
    LAYOUT.bottomNavHeight +
    Math.max(insets.bottom, 10) +
    (currentStation ? LAYOUT.miniPlayerHeight + SPACING.md : SPACING.md);

  const qualityLabel =
    settings.audioQuality === 'high'
      ? FA.settings.qualityHigh
      : settings.audioQuality === 'saver'
        ? FA.settings.qualitySaver
        : FA.settings.qualityAuto;

  const themeLabel =
    settings.themeVariant === 'midnight'
      ? FA.settings.themeMidnight
      : FA.settings.themeDeepSpace;

  const disconnectLabel =
    settings.disconnectBehavior === 'auto_reconnect'
      ? FA.settings.reconnectAuto
      : FA.settings.reconnectManual;

  const handleCycleQuality = () => {
    Haptics.selectionAsync().catch(() => {});
    const order: AudioQualityPreference[] = ['auto', 'high', 'saver'];
    const next = order[(order.indexOf(settings.audioQuality) + 1) % order.length];
    void updateSettings({ audioQuality: next });
  };

  const handleToggleTheme = () => {
    Haptics.selectionAsync().catch(() => {});
    void updateSettings({
      themeVariant: settings.themeVariant === 'deep_space' ? 'midnight' : 'deep_space',
    });
  };

  const handleToggleDisconnectBehavior = () => {
    Haptics.selectionAsync().catch(() => {});
    void updateSettings({
      disconnectBehavior:
        settings.disconnectBehavior === 'auto_reconnect' ? 'stop' : 'auto_reconnect',
    });
  };

  const handleClearCache = () => {
    Alert.alert(FA.settings.clearCacheConfirmTitle, FA.settings.clearCacheConfirmMessage, [
      { text: FA.common.cancel, style: 'cancel' },
      {
        text: FA.common.clear,
        style: 'destructive',
        onPress: async () => {
          await clearCache();
          queryClient.clear();
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
          Alert.alert(FA.appName, FA.settings.cacheCleared);
        },
      },
    ]);
  };

  const handleContactUs = () => {
    const mailto = `mailto:${FA.about.contactEmail}?subject=${encodeURIComponent(FA.appName)}`;
    Linking.openURL(mailto).catch(() => {
      Alert.alert(FA.settings.contactUs, FA.about.contactEmail);
    });
  };

  return (
    <CosmicBackground>
      <View style={{ paddingTop: insets.top }}>
        {isOffline ? <OfflineBanner /> : null}
        <AppHeader
          title={FA.settings.title}
          startSlot={
            <View style={styles.iconCircle}>
              <Ionicons name="settings-outline" size={19} color={COLORS.neonBlue} />
            </View>
          }
        />
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={[styles.content, { paddingBottom: bottomPadding + 16 }]}
        showsVerticalScrollIndicator={false}
      >
        {/* General */}
        <Text style={[styles.groupTitle, { textAlign: rtlTextAlign() }]}>
          {FA.settings.groups.general}
        </Text>
        <GlassPanel borderRadius={RADIUS.lg} style={styles.groupCard}>
          <SettingRow
            icon="globe-outline"
            title={FA.settings.language}
            valueText={FA.settings.languageValue}
          />
          <SettingRow
            icon="color-palette-outline"
            title={FA.settings.theme}
            valueText={themeLabel}
            showChevron
            onPress={handleToggleTheme}
            isLast
          />
        </GlassPanel>

        {/* Audio */}
        <Text style={[styles.groupTitle, { textAlign: rtlTextAlign() }]}>
          {FA.settings.groups.audio}
        </Text>
        <GlassPanel borderRadius={RADIUS.lg} style={styles.groupCard}>
          <SettingRow
            icon="cellular-outline"
            title={FA.settings.audioQuality}
            valueText={qualityLabel}
            showChevron
            onPress={handleCycleQuality}
          />
          <SettingRow
            icon="musical-notes-outline"
            title={FA.settings.backgroundPlayback}
            subtitle={FA.settings.backgroundPlaybackDesc}
            rightControl={
              <Switch
                value={settings.backgroundPlayback}
                onValueChange={(value) => {
                  Haptics.selectionAsync().catch(() => {});
                  void updateSettings({ backgroundPlayback: value });
                }}
                trackColor={{ false: '#1E293B', true: 'rgba(22, 139, 255, 0.55)' }}
                thumbColor={settings.backgroundPlayback ? COLORS.neonBlue : '#94A3B8'}
              />
            }
          />
          <SettingRow
            icon="sync-outline"
            title={FA.settings.disconnectBehavior}
            valueText={disconnectLabel}
            showChevron
            onPress={handleToggleDisconnectBehavior}
            isLast
          />
        </GlassPanel>

        {/* Storage */}
        <Text style={[styles.groupTitle, { textAlign: rtlTextAlign() }]}>
          {FA.settings.groups.storage}
        </Text>
        <GlassPanel borderRadius={RADIUS.lg} style={styles.groupCard}>
          <SettingRow
            icon="server-outline"
            title={FA.settings.cacheManagement}
            valueText={`${formatPersianNumber(cachedStationCount)} ${FA.settings.cacheCountUnit}`}
          />
          <SettingRow
            icon="trash-outline"
            title={FA.settings.clearCache}
            subtitle={FA.settings.clearCacheDesc}
            showChevron
            onPress={handleClearCache}
            isLast
          />
        </GlassPanel>

        {/* About */}
        <Text style={[styles.groupTitle, { textAlign: rtlTextAlign() }]}>
          {FA.settings.groups.about}
        </Text>
        <GlassPanel borderRadius={RADIUS.lg} style={styles.groupCard}>
          <SettingRow
            icon="radio-outline"
            title={FA.settings.aboutApp}
            showChevron
            onPress={() => router.push('/about')}
          />
          <SettingRow
            icon="code-slash-outline"
            title={FA.settings.version}
            valueText={toPersianDigits(appVersion)}
          />
          <SettingRow
            icon="mail-outline"
            title={FA.settings.contactUs}
            showChevron
            onPress={handleContactUs}
            isLast
          />
        </GlassPanel>
      </ScrollView>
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
  scroll: {
    flex: 1,
  },
  content: {
    paddingHorizontal: SPACING.md,
    paddingTop: SPACING.xs,
  },
  groupTitle: {
    fontFamily: FONTS.bold,
    fontSize: 13,
    color: COLORS.neonBlue,
    marginTop: SPACING.md,
    marginBottom: SPACING.xs,
    paddingHorizontal: 4,
  },
  groupCard: {
    overflow: 'hidden',
  },
  row: {
    alignItems: 'center',
    paddingHorizontal: SPACING.md,
    paddingVertical: 14,
    gap: SPACING.sm,
  },
  rowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(37, 59, 89, 0.45)',
  },
  rowIconBox: {
    width: 34,
    height: 34,
    borderRadius: 10,
    backgroundColor: 'rgba(22, 139, 255, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(39, 200, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTextCol: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontFamily: FONTS.semiBold,
    fontSize: 14,
    color: COLORS.textPrimary,
  },
  rowSubtitle: {
    fontFamily: FONTS.regular,
    fontSize: 11.5,
    color: COLORS.textSecondary,
    lineHeight: 17,
  },
  rowEnd: {
    alignItems: 'center',
    gap: 6,
  },
  rowValue: {
    fontFamily: FONTS.medium,
    fontSize: 12.5,
    color: COLORS.textSecondary,
  },
  pressed: {
    backgroundColor: 'rgba(22, 139, 255, 0.08)',
  },
});
